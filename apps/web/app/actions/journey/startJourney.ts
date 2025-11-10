"use server";

import { initDao, knex } from "@boost/db";
import { FormId, TenantId, UserId } from "@boost/types";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import formatAnswer from "services/forms/format-answer";
import * as z from "zod";

const schema = z.object({
  entryFormId: z.uuid(),
  newJourney: z.boolean().optional(),
  tenantId: z.uuid(),
  tenantSlug: z.string(),
});

/**
 * Ensures an active journey session exists for the current user and returns the session and initial answers state.
 *
 * @param input.entryFormId - UUID of the entry form to start a journey from
 * @param input.newJourney - When true, forces treating the session as a newly started journey
 * @param input.tenantId - UUID of the tenant that should own the form
 * @param input.tenantSlug - Tenant subdomain used to construct redirect return URLs for unauthenticated users
 * @returns An object with `journey_session` (the active journey session), `answers` (initially empty), and `isNewJourney` (`true` if the session is new), or an `AppError` describing a failure (e.g., form not found or archived)
 */
export async function startJourney(input: {
  entryFormId: string;
  newJourney: boolean;
  tenantId: string;
  tenantSlug: string;
}) {
  const session = await auth();
  return safeAction(
    async () => {
      const { entryFormId, newJourney, tenantId, tenantSlug } = schema.parse(input);
      if (!session || !session.user.id) {
        return AppError.unauthorized("Unauthorized");
      }
      // if (!session || session.user.isAnonymous) {
      //   const baseUrl = appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN;
      //   const port = appEnvSchema.APP_ENV === "local" ? ":3000" : "";
      //   const protocol = appEnvSchema.APP_ENV === "local" ? "http" : "https";
      //   const returnUrl = `${protocol}://${tenantSlug}.${baseUrl}${port}/intake`;
      //   const url = new URL(`${protocol}://${baseUrl}${port}/auth/create-account`);
      //   url.searchParams.set("returnUrl", returnUrl);
      //   redirect(url.toString());
      // }

      const db = knex();

      // Use transaction to ensure atomicity and avoid race conditions
      return db.transaction(async (trx) => {
        const dao = initDao(trx);
        // Verify the form exists and belongs to the session's tenant
        const form = await dao.form.getById(entryFormId, trx);

        if (!form || form.tenant_id !== tenantId) {
          return AppError.notFound("Form not found or access denied");
        }

        if (form.state !== "published") {
          return AppError.badRequest("Cannot start journey with archived form");
        }

        // Use upsert to create or get existing active journey session
        // This prevents race conditions where multiple concurrent requests
        // could create duplicate active sessions
        const journey = await dao.journeySession.upsertActiveSession(
          {
            user_id: session.user.id as UserId,
            tenant_id: form.tenant_id as TenantId,
            entry_form_id: entryFormId as FormId,
          },
          trx
        );

        // Check if this is a new journey or existing one
        // We can determine this by checking if the journey was just created
        // (started_at is very recent) or if newJourney flag is set

        const isNewJourney =
          newJourney ||
          (journey.started_at &&
            new Date().getTime() - new Date(journey.started_at).getTime() < 1000); // Within 1 second

        if (!isNewJourney) {
          const answers: Record<string, unknown> = {};

          const data = await db("form_answer")
            .where("journey_session_id", journey.id)
            .where("tenant_id", form.tenant_id)
            .where("form_id", form.id)
            .select("*");

          data.forEach((answer) => formatAnswer(answer, answers));
          return {
            journey_session: journey,
            answers,
            isNewJourney: false,
          };
        }

        return {
          journey_session: journey,
          answers: {},
          isNewJourney: true,
        };
      });
    },
    {
      params: input,
      metricName: "action.journey.startJourney",
      session,
    }
  );
}

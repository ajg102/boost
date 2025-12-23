import { NextRequest } from "next/server";

import { AppError, safeApiRoute } from "models/error";

import {
  FormAnswer,
  FormAnswerInitializer,
  FormField,
  initDao,
  JourneySession,
  JourneySessionId,
} from "@boost/db";
import getDb from "@boost/db/src/knex";
import { auth } from "auth";
import normalizeAnswer from "services/forms/normalize-answer";

export const runtime = "nodejs";

/**
 * Create or update a form answer for an active journey session.
 *
 * Validates the user session, form, field, and active journey session ownership, normalizes the provided value, and upserts the answer keyed by (journey_session_id, question_key).
 *
 * @returns A Response with HTTP 201 on successful create/update; returns AppError responses for error cases (400 when no session, 404 when form, field, or journey session are not found).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ formId: string }> }) {
  const userSession = await auth();
  return safeApiRoute(
    req,
    async (req) => {
      const { formId } = await params;
      const db = getDb();
      const dao = initDao(db);

      // Get user session from tenant-specific cookie
      if (!userSession) {
        return AppError.badRequest("No session found");
      }

      const form = await dao.form.getById(formId);
      if (!form) {
        return AppError.notFound("Form not found");
      }

      // Parse request body
      const body = (await req.json()) as {
        field: FormField;
        journeySessionId: JourneySessionId;
        value: any;
      };
      const field = await db<FormField>("form_field")
        .where("id", body.field.id)
        .where("form_id", formId)
        .first();

      if (!field) {
        return AppError.notFound("Field not found");
      }
      const normalized = normalizeAnswer(field, body.value);

      // ensure a journey session is active
      const journeySession = await db<JourneySession>("journey_session")
        .where("id", body.journeySessionId)
        .where("status", "active")
        .where("user_id", userSession.user.id)
        .where("entry_form_id", form.id)
        .first();
      if (!journeySession) {
        return AppError.notFound("Journey session not found");
      }

      const formAnswer: FormAnswerInitializer = {
        tenant_id: journeySession.tenant_id,
        form_id: form.id,
        field_id: field.id,
        journey_session_id: journeySession.id,
        question_key: field.question_key,
        field_label_snapshot: field.label,
        field_type: field.type,
        option_key: normalized.optionKey ?? null,
        option_label_snapshot: normalized.optionLabel ?? null,
        value_json: normalized.valueJson,
      };

      await db<FormAnswer>("form_answer")
        .insert(formAnswer)
        .onConflict(
          db.raw(`(journey_session_id, question_key) WHERE journey_session_id IS NOT NULL`)
        )
        .merge({
          field_type: field.type,
          option_key: normalized.optionKey,
          option_label_snapshot: normalized.optionLabel,
          value_json: normalized.valueJson,
          created_at: db.fn.now(), // Update timestamp on conflict
        });
    },
    {
      successStatus: 201,
      includeCorrelationId: true,
      metricName: "api.forms.field",
      session: userSession,
    }
  );
}

/**
 * Indicate route readiness by returning an empty 200 response with caching disabled.
 *
 * @returns A Response with status 200 and a "cache-control: no-store" header.
 */
export async function HEAD() {
  return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
}

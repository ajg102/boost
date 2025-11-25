"use server";

import {
  FormSubmission,
  FormSubmissionStatus,
  initDao,
  JourneyMilestone,
  JourneyRecommendation,
  JourneyTodo,
  knex,
  TenantSettings,
  UserId,
} from "@boost/db";
import { auth } from "auth";
import { NodeType } from "components/workflow-editor/node-factory";
import { AppError, safeAction } from "models/error";
import { redirect } from "next/navigation";
import { generateJourneyContext } from "services/ai/generateJourneyContext";
import { hashInput } from "services/ai/hashInput";
import invokeJourneyGeneration from "services/ai/journeys";
import {
  buildMilestoneInsertData,
  buildRecommendationInsertData,
  buildTodoInsertData,
} from "services/ai/journeys/buildInsertData";
import { scrubFormAnswers } from "services/ai/pii";
import { generateAndUploadPDF } from "services/pdf/generatePdf";
import startEngagement from "services/tenants/startEngagement";
import { z } from "zod";
import { startExecution } from "../workflow/startExecution";

const schema = z.object({
  journeySessionId: z.string(),
});

const attrsSchema = z.object({
  agent_input_hash: z.string().optional(),
});

/**
 * Generate and persist a journey for a given journey session, then redirect to the session's results page.
 *
 * @param input - Object containing `journeySessionId` of the journey session to generate
 * @returns An `AppError` when authorization, lookup, or AI generation fails; otherwise performs a redirect to the intake results page for the session (no value returned)
 */
export async function generateJourney(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { journeySessionId } = schema.parse(input);
      if (!session || !session?.user.id || session.user.isAnonymous) {
        return AppError.unauthorized("Unauthorized");
      }
      const db = knex();
      const dao = initDao(db);
      const journeySession = await dao.journeySession.getById(journeySessionId);
      if (!journeySession) {
        return AppError.notFound("Journey session not found");
      }
      const tenant = await dao.tenant.getTenantById(journeySession.tenant_id);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const { prefs, formAnswers, programs } = await generateJourneyContext(
        db,
        tenant,
        journeySession.id
      );

      const piiPrefs = {
        strip_urls: !!prefs?.pii?.strip_urls,
        strip_emails: !!prefs?.pii?.strip_emails,
        strip_phones: !!prefs?.pii?.strip_phones,
      };
      const scrubbedAnswers = scrubFormAnswers(formAnswers, piiPrefs);

      const inputSnapshot = { prefs, programs, answers: formAnswers };
      const hash = hashInput(inputSnapshot);

      const attrs = attrsSchema.safeParse(journeySession.attrs_json);
      if (attrs.success && attrs.data.agent_input_hash === hash) {
        console.log("cached journey generated, redirecting to results");
        // cached journey generated, return the cached journey
        redirect(`/intake/${journeySession.id}/results`);
      }

      const output = await invokeJourneyGeneration({
        tenantPrefs: prefs,
        programs,
        formAnswers: scrubbedAnswers,
        journeyId: journeySession.id,
      });

      if (output instanceof AppError) {
        return output;
      }

      const result = await knex().transaction(async (trx) => {
        await trx("journey_todo").delete().where("journey_session_id", journeySession.id);
        await trx("journey_recommendation").delete().where("journey_session_id", journeySession.id);
        await trx("journey_milestone").delete().where("journey_session_id", journeySession.id);

        let journeyRecommendations: JourneyRecommendation[] = [];
        let journeyTodos: JourneyTodo[] = [];
        let journeyMilestones: JourneyMilestone[] = [];

        const helperData = {
          journeySessionId: journeySession.id,
          tenantId: tenant.id,
          programs,
          tenantPrefs: prefs,
        };
        const recRows = buildRecommendationInsertData(output.recommendations, helperData);
        if (recRows.length) {
          journeyRecommendations = await trx("journey_recommendation")
            .insert(recRows)
            .returning("*");
        }

        const todoRows = buildTodoInsertData(output.todos, helperData);
        if (todoRows.length) {
          journeyTodos = await trx("journey_todo").insert(todoRows).returning("*");
        }

        const milestoneRows = buildMilestoneInsertData(output.checkpoints, helperData);
        if (milestoneRows.length) {
          journeyMilestones = await trx("journey_milestone").insert(milestoneRows).returning("*");
        }

        const newAttrs = {
          ...((journeySession.attrs_json as any) ?? {}),
          agent_input_hash: hash,
        };
        await trx("journey_session")
          .update({ attrs_json: newAttrs, status: "completed", completed_at: db.fn.now() })
          .where({ id: journeySession.id });

        await trx<FormSubmission>("form_submission").insert({
          tenant_id: tenant.id,
          form_id: journeySession.entry_form_id,
          user_id: session.user.id as UserId,
          metadata: {
            journey_session_id: journeySession.id,
          },
        });

        const defaultStatus = await trx<TenantSettings>("tenant_settings")
          .where("tenant_id", tenant.id)
          .where("key", "submission.default_status")
          .first();

        await trx<FormSubmissionStatus>("form_submission_status").insert({
          status: (defaultStatus?.value as { value: string })?.value || "pending",
          performed_by_user_id: session.user.id as UserId,
          performed_at: db.fn.now(),
          valid_from: db.fn.now(),
          valid_to: null,
        });

        return {
          journeyRecommendations,
          journeyTodos,
          journeyMilestones,
        };
      });

      const workflows = await db("workflow")
        .select("workflow.*")
        .join("workflow_node", "workflow.id", "workflow_node.workflow_id")
        .where("tenant_id", tenant.id)
        .where("workflow_node.type", NodeType.BOOST_FORM_SUBMISSION);
      const uniqueWorkflows = [...new Set(workflows.map((workflow) => workflow.id))];
      await Promise.all(
        uniqueWorkflows.map((workflowId) => startExecution(workflowId, { journeySessionId }))
      );
      try {
        const tenantBrand = await dao.tenantBrand.getByTenantId(tenant.id);
        const pdfResult = await generateAndUploadPDF({
          formAnswers,
          recommendations: result.journeyRecommendations,
          todos: result.journeyTodos,
          milestones: result.journeyMilestones,
          programs,
          tenant,
          tenantBrand,
          journeySessionId: journeySession.id,
        });

        if (pdfResult.success && pdfResult.pdfBuffer) {
          await startEngagement({
            tenant,
            journeyTodos: result.journeyTodos,
            journeyMilestones: result.journeyMilestones,
            journeyRecommendations: result.journeyRecommendations.map((recommendation) => ({
              ...recommendation,
              program_name:
                programs.find((program) => program.program_id === recommendation.program_id)
                  ?.name ?? "",
              program_summary:
                programs.find((program) => program.program_id === recommendation.program_id)
                  ?.summary ?? "",
            })),
            user: session.user,
            pdfBuffer: pdfResult.pdfBuffer,
          });
        }
      } catch (error) {
        console.error("Error starting engagement:", error);
        // don't have engagement block response
        // TODO: queue up a job to send the engagement notification
      }

      redirect(`/intake/${journeySession.id}/results`);
    },
    {
      params: input,
      metricName: "action.journey.generateJourney",
      session,
    }
  );
}

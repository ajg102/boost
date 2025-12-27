"use server";

import { GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { appEnvSchema } from "@boost/config/web";
import {
  FormAnswer,
  initDao,
  JourneyMilestone,
  JourneyRecommendation,
  JourneySession,
  JourneyTodo,
  knex,
  ProgramVersion,
} from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeAction } from "models/error";
import { getS3Client } from "services/aws/s3";
import formatAnswer from "services/forms/format-answer";
import { z } from "zod";

const schema = z.object({
  tenantId: z.string(),
  submissionId: z.string(),
});

export interface SubmissionDetailsData {
  journeySession: JourneySession & {
    user_name: string | null;
    user_email: string | null;
  };
  formSubmissionId: string | null;
  formSubmissionStatus: {
    status: string;
    status_label: string | null;
    status_base_color: string | null;
  } | null;
  canEdit: boolean;
  formAnswers: (FormAnswer & { enable_other: boolean })[];
  answers: Record<string, unknown>;
  recommendations: (JourneyRecommendation & {
    program: ProgramVersion | undefined;
  })[];
  todos: JourneyTodo[];
  milestones: JourneyMilestone[];
  scoringUrl: string | null;
}

/**
 * Fetches detailed submission data for a form submission or journey session.
 *
 * @param input - Object containing `tenantId` and `submissionId`
 * @returns Submission details data including journey session, form answers, recommendations, todos, milestones, and scoring URL
 */
export async function getSubmissionDetails(input: z.infer<typeof schema>) {
  const session = await auth();
  return safeAction(
    async () => {
      const { tenantId, submissionId } = schema.parse(input);

      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }

      const db = knex();
      const dao = initDao(db);

      const tenant = await dao.tenant.getTenantById(tenantId);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const openfga = new OpenFgaDao();
      const [canView, canEdit] = await Promise.all([
        openfga.check({
          user: user(session.user.id),
          relation: "viewer",
          object: obj("tenant", tenant.id),
        }),
        openfga.check({
          user: user(session.user.id),
          relation: "editor",
          object: obj("tenant", tenant.id),
        }),
      ]);
      if (!canView) {
        return AppError.unauthorized("Unauthorized");
      }

      // First, try to find as form_submission (primary path)
      let journeySessionResult:
        | (JourneySession & { user_name: string | null; user_email: string | null })
        | undefined;

      const formSubmission = await db("form_submission")
        .where("id", submissionId)
        .where("tenant_id", tenantId)
        .first();

      if (formSubmission) {
        // Extract journey_session_id from metadata
        const metadata = formSubmission.metadata as { journey_session_id?: string } | null;
        const journeySessionId = metadata?.journey_session_id;

        if (journeySessionId) {
          // Find journey_session using the ID from metadata
          journeySessionResult = await db<JourneySession>("journey_session")
            .join("user", "journey_session.user_id", "user.id")
            .where("journey_session.tenant_id", tenantId)
            .where("journey_session.id", journeySessionId)
            .select("journey_session.*", "user.name as user_name", "user.email as user_email")
            .first();
        }
      }

      // Fallback: Try to find as journey_session directly (for backward compatibility)
      if (!journeySessionResult) {
        journeySessionResult = await db<JourneySession>("journey_session")
          .join("user", "journey_session.user_id", "user.id")
          .where("journey_session.tenant_id", tenantId)
          .where("journey_session.id", submissionId)
          .select("journey_session.*", "user.name as user_name", "user.email as user_email")
          .first();
      }

      if (!journeySessionResult) {
        return AppError.notFound("Submission not found");
      }

      const journeySession = journeySessionResult as JourneySession & {
        user_name: string | null;
        user_email: string | null;
      };

      // Get form submission status if formSubmission exists
      let formSubmissionId: string | null = null;
      let formSubmissionStatus: {
        status: string;
        status_label: string | null;
        status_base_color: string | null;
      } | null = null;

      if (formSubmission) {
        formSubmissionId = formSubmission.id;
        // Get current status from view
        const currentStatus = await db("form_submission_status_current")
          .where("form_submission_id", formSubmission.id)
          .first();

        if (currentStatus) {
          // Get status label and color from tenant_form_submission_status
          const tenantStatus = await db("tenant_form_submission_status")
            .where("tenant_id", tenantId)
            .where("status", currentStatus.status)
            .where("is_active", true)
            .whereNull("archived_at")
            .first();

          formSubmissionStatus = {
            status: currentStatus.status,
            status_label: tenantStatus?.label || currentStatus.status,
            status_base_color: tenantStatus?.base_color || "gray",
          };
        }
      }

      // Get form answers
      const formAnswers = await db<FormAnswer>("form_answer")
        .where("journey_session_id", journeySession.id)
        .where("tenant_id", tenantId)
        .select<(FormAnswer & { enable_other: boolean })[]>(
          "form_answer.*",
          "form_field.enable_other"
        )
        .join("form_field", "form_answer.field_id", "form_field.id")
        .orderBy("form_answer.created_at", "asc");

      // Format answers
      const answers: Record<string, unknown> = {};
      formAnswers.forEach((answer) => formatAnswer(answer, answers));

      // Get recommendations, todos, and milestones
      const [recommendations, todos, milestones, programVersions] = await Promise.all([
        db<JourneyRecommendation>("journey_recommendation")
          .where("journey_session_id", journeySession.id)
          .where("tenant_id", tenantId)
          .orderBy("rank", "asc")
          .select("*"),
        db<JourneyTodo>("journey_todo")
          .where("journey_session_id", journeySession.id)
          .where("tenant_id", tenantId)
          .orderBy("rank", "asc")
          .select("*"),
        db<JourneyMilestone>("journey_milestone")
          .where("journey_session_id", journeySession.id)
          .where("tenant_id", tenantId)
          .orderBy("target_at", "desc")
          .select("*"),
        db<ProgramVersion>("program_version")
          .where("tenant_id", tenantId)
          .where("is_current", true)
          .select("*"),
      ]);

      const recommendationsWithPrograms = recommendations.map((recommendation) => ({
        ...recommendation,
        program: programVersions.find(
          (program) => program.program_id === recommendation.program_id
        ),
      }));

      // Check for scoring data in S3
      // Use journeySession.id for scoring lookup since scoring is stored by journey_session_id
      let scoringUrl: string | null = null;
      const s3Client = getS3Client();
      const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;

      if (bucketName) {
        try {
          const Key = `journeys/${journeySession.id}/output-score.json`;
          await s3Client.send(new HeadObjectCommand({ Bucket: bucketName, Key }));
          scoringUrl = await getSignedUrl(
            s3Client,
            new GetObjectCommand({ Bucket: bucketName, Key }),
            {
              expiresIn: 900,
            }
          );
        } catch (error) {
          // Scoring data doesn't exist, which is fine
          scoringUrl = null;
        }
      }

      return {
        journeySession,
        formSubmissionId,
        formSubmissionStatus,
        canEdit,
        formAnswers,
        answers,
        recommendations: recommendationsWithPrograms,
        todos,
        milestones,
        scoringUrl,
      } as SubmissionDetailsData;
    },
    {
      params: input,
      metricName: "action.submissions.getDetails",
      session,
    }
  );
}

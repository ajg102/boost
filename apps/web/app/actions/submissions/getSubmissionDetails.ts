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
  formAnswers: FormAnswer[];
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
      const allowed = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", tenant.id),
      });
      if (!allowed) {
        return AppError.unauthorized("Unauthorized");
      }

      // Try to find as journey_session first (for backward compatibility)
      let journeySessionResult = await db<JourneySession>("journey_session")
        .join("user", "journey_session.user_id", "user.id")
        .where("journey_session.tenant_id", tenantId)
        .where("journey_session.id", submissionId)
        .select("journey_session.*", "user.name as user_name", "user.email as user_email")
        .first();

      // If not found as journey_session, try to find via form_submission -> journey_session
      if (!journeySessionResult) {
        const formSubmission = await db("form_submission")
          .where("id", submissionId)
          .where("tenant_id", tenantId)
          .first();

        if (formSubmission) {
          // Find journey_session by matching form_id and user_id
          // Try to find a journey_session that matches the form_submission's form and user
          journeySessionResult = await db<JourneySession>("journey_session")
            .join("user", "journey_session.user_id", "user.id")
            .where("journey_session.tenant_id", tenantId)
            .where("journey_session.entry_form_id", formSubmission.form_id)
            .where("journey_session.user_id", formSubmission.user_id)
            .select("journey_session.*", "user.name as user_name", "user.email as user_email")
            .orderBy("journey_session.started_at", "desc")
            .first();
        }
      }

      if (!journeySessionResult) {
        return AppError.notFound("Submission not found");
      }

      const journeySession = journeySessionResult as JourneySession & {
        user_name: string | null;
        user_email: string | null;
      };

      // Get form answers
      const formAnswers = await db<FormAnswer>("form_answer")
        .where("journey_session_id", journeySession.id)
        .where("tenant_id", tenantId)
        .select("*")
        .orderBy("created_at", "asc");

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

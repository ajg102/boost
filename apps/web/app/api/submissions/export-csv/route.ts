import { initDao, knex } from "@boost/db";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import {
  FormSubmission,
  JourneyMilestone,
  JourneyRecommendation,
  JourneySession,
  JourneySessionId,
  JourneyTodo,
  ProgramCurrent,
  ProgramId,
  User,
} from "@boost/types";
import { auth } from "auth";
import { json2csv } from "json-2-csv";
import { AppError, safeApiRoute } from "models/error";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await auth();

  return safeApiRoute(
    req,
    async (req) => {
      if (!session) {
        return AppError.unauthorized("Unauthorized");
      }
      const sp = req.nextUrl.searchParams;
      const tenantSlug = sp.get("tenantSlug");
      if (!tenantSlug) {
        return AppError.badRequest("Tenant slug is required");
      }

      const db = knex();
      const dao = initDao(db);
      const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
      if (!tenant) {
        return AppError.notFound("Tenant not found");
      }

      const openfga = new OpenFgaDao();
      const canView = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", tenant.id),
      });
      if (!canView) {
        return AppError.unauthorized("Unauthorized");
      }

      const submissions = await db<FormSubmission>("form_submission")
        .select<(FormSubmission & { user_name: string; user_email: string })[]>(
          "form_submission.*",
          "user.name as user_name",
          "user.email as user_email"
        )
        .join<User>("user", "form_submission.user_id", "user.id")
        .where("tenant_id", tenant.id);

      const journeyIds = submissions
        .filter((submission) => Boolean(submission.journey_id))
        .map((submission) => submission.journey_id) as JourneySessionId[];
      const uniqueJourneyIds = [...new Set(journeyIds)];

      const [programs, journeySessions, todos, milestones, recommendations] = await Promise.all([
        dao.program.getByTenantId(tenant.id),
        db<JourneySession>("journey_session")
          .whereIn("id", uniqueJourneyIds)
          .where("tenant_id", tenant.id),
        db<JourneyTodo>("journey_todo")
          .whereIn("journey_session_id", uniqueJourneyIds)
          .where("tenant_id", tenant.id),
        db<JourneyMilestone>("journey_milestone")
          .whereIn("journey_session_id", uniqueJourneyIds)
          .where("tenant_id", tenant.id),
        db<JourneyRecommendation>("journey_recommendation")
          .whereIn("journey_session_id", uniqueJourneyIds)
          .where("tenant_id", tenant.id),
      ]);

      const programMap = new Map<ProgramId, ProgramCurrent>();
      for (const program of programs) {
        programMap.set(program.program_id, program);
      }

      const apexDomain = process.env.NEXT_PUBLIC_APEX_DOMAIN;
      if (!apexDomain) {
        throw new Error("NEXT_PUBLIC_APEX_DOMAIN environment variable is not set");
      }

      const submissionsWithJourneyData = submissions.map((submission) => {
        const journeySession = journeySessions.find(
          (journeySession) => journeySession.id === submission.journey_id
        );
        const todo = todos.filter((todo) => todo.journey_session_id === submission.journey_id);
        const milestone = milestones.filter(
          (milestone) => milestone.journey_session_id === submission.journey_id
        );
        const recommendation = recommendations.filter(
          (recommendation) => recommendation.journey_session_id === submission.journey_id
        );

        const todoData = todo.map((todo) => {
          return {
            title: todo.title,
            description: todo.description ?? "No description",
            due_at: todo.due_at ? todo.due_at.toLocaleString("en-US") : "No due date",
            priority: todo.rank,
          };
        });

        const milestoneData = milestone.map((milestone) => {
          return {
            title: milestone.title,
            summary: milestone.summary ?? "No summary",
            target_at: milestone.target_at
              ? milestone.target_at.toLocaleString("en-US")
              : "No target date",
          };
        });

        const recommendationData = recommendation.map((recommendation) => {
          return {
            title: recommendation.title ?? "No title",
            summary: recommendation.summary ?? "No summary",
            program: recommendation.program_id
              ? programMap.get(recommendation.program_id)?.name
              : "No program",
            reasons: recommendation.reasons_json
              ? (recommendation.reasons_json as string[]).join(`, `)
              : "No reasons",
          };
        });

        return {
          user_name: submission.user_name,
          user_email: submission.user_email,
          created_at: submission.created_at.toLocaleString("en-US"),
          journey_started_at: journeySession?.started_at
            ? journeySession.started_at.toLocaleString("en-US")
            : "No start date",
          journey_completed_at: journeySession?.completed_at
            ? journeySession.completed_at.toLocaleString("en-US")
            : "No completion date",
          todos: todoData,
          milestones: milestoneData,
          recommendations: recommendationData,
          pdfUrl: submission.journey_id
            ? `https://${apexDomain}/api/journeys/${submission.journey_id}/pdf-url`
            : "No PDF Available",
        };
      });

      const csvData = await json2csv(submissionsWithJourneyData, {
        arrayIndexesAsKeys: true,
        unwindArrays: true,
      });
      return new NextResponse(csvData, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="submissions-${new Date()
            .toISOString()
            .replace(/[:.]/g, "-")}.csv"`,
        },
      });
    },
    {
      metricName: "api.submissions.exportCsv",
      session,
    }
  );
}

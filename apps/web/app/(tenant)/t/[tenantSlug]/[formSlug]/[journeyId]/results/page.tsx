import {
  initDao,
  JourneyMilestone,
  JourneyRecommendation,
  JourneySession,
  JourneyTodo,
  knex,
  ProgramVersion,
} from "@boost/db";
import { auth } from "auth";
import { ResultsDisplay } from "components/tenant/journey-results";
import { notFound } from "next/navigation";

interface ResultsPageProps {
  params: Promise<{
    tenantSlug: string;
    journeyId: string;
  }>;
}

/**
 * Render the results page for a completed journey session.
 *
 * Loads the tenant and a completed journey session identified by `tenantSlug` and `journeyId`. If the tenant, session, or user session is missing, triggers a 404 via `notFound()`. Fetches recommendations, todos, milestones, and current program versions, attaches program data to each recommendation, and returns a ResultsDisplay component populated with these assets and the journey session.
 *
 * @param params - A promise resolving to route params containing `tenantSlug` and `journeyId`
 * @returns The ResultsDisplay React element populated with enriched `recommendations`, `todos`, `milestones`, and the `journeySession`
 */
export default async function ResultsPage({ params }: ResultsPageProps) {
  const { journeyId, tenantSlug } = await params;

  const db = knex();
  const dao = initDao(db);
  const session = await auth();
  if (!session || !session.user.id) {
    notFound();
  }

  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);

  if (!tenant) {
    notFound();
  }

  // removing user_id check to allow public access to results page
  const data = await db<JourneySession>("journey_session")
    .join("form", "journey_session.entry_form_id", "form.id")
    .select<JourneySession & { completion_message_markdown: string | null }>(
      "journey_session.*",
      "form.completion_message_markdown as completion_message_markdown"
    )
    .where("journey_session.tenant_id", tenant.id)
    //.where("user_id", session.user.id)
    .where("journey_session.id", journeyId)
    .where("journey_session.status", "completed")
    .first();

  if (!data) {
    notFound();
  }

  const recommendations = await db<JourneyRecommendation>("journey_recommendation")
    .where("journey_session_id", data.id)
    .where("tenant_id", tenant.id)
    .orderBy("rank", "asc")
    .select("*");

  const todos = await db<JourneyTodo>("journey_todo")
    .where("journey_session_id", data.id)
    .where("tenant_id", tenant.id)
    .orderBy("rank", "asc")
    .select("*");

  const milestones = await db<JourneyMilestone>("journey_milestone")
    .where("journey_session_id", data.id)
    .where("tenant_id", tenant.id)
    .orderBy("target_at", "desc")
    .select("*");

  const programVersions = await db<ProgramVersion>("program_version")
    .whereIn(
      "program_id",
      recommendations.map((recommendation) => recommendation.program_id)
    )
    .where("tenant_id", tenant.id)
    .where("is_current", true)
    .select("*");

  const recommendationsWithPrograms = recommendations.map((recommendation) => ({
    ...recommendation,
    program: programVersions.find((program) => program.program_id === recommendation.program_id),
  }));

  return (
    <ResultsDisplay
      recommendations={recommendationsWithPrograms}
      todos={todos}
      tenant={tenant}
      milestones={milestones}
      journeySession={data}
    />
  );
}

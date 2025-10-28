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
 * Render the results view for a journey.
 *
 * Fetches the journey session and tenant, loads recommendations, todos, and checkpoints for that journey, and renders the ResultsDisplay component with the retrieved datasets. If no journey is found for the given `journeyId`, `notFound()` is invoked to trigger a 404 page.
 *
 * @param params - A promise resolving to route params that include `tenant` and `journeyId`
 * @returns The ResultsDisplay React element populated with `recommendations`, `todos`, `checkpoints`, and `journeyId`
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

  const data = await db<JourneySession>("journey_session")
    .where("tenant_id", tenant.id)
    .where("user_id", session.user.id)
    .where("id", journeyId)
    .where("status", "completed")
    .first();

  if (!data) {
    notFound();
  }

  const recommendations = await db<JourneyRecommendation>("journey_recommendation")
    .where("journey_session_id", data.id)
    .where("tenant_id", tenant.id)
    .select("*");

  const todos = await db<JourneyTodo>("journey_todo")
    .where("journey_session_id", data.id)
    .where("tenant_id", tenant.id)
    .select("*");

  const milestones = await db<JourneyMilestone>("journey_milestone")
    .where("journey_session_id", data.id)
    .where("tenant_id", tenant.id)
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
      milestones={milestones}
    />
  );
}

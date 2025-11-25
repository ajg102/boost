import { initDao, JourneySession, knex } from "@boost/db";
import { auth } from "auth";
import TenantLandingPage from "components/tenant/landing-page";
import { notFound } from "next/navigation";
import getPublishedFormBySlug from "services/tenants/getPublishedFormBySlug";

// Force dynamic rendering to ensure fresh session data on each request
export const dynamic = "force-dynamic";

/**
 * Renders the tenant-specific landing page for a published form using the current authenticated user and any existing journey.
 *
 * Invokes `notFound()` (resulting in a 404 response) if the tenant does not exist or the published form does not exist.
 * Note: Session authentication is handled by EnsureAuth in the root layout to avoid race conditions.
 *
 * @param params - A promise that resolves to an object containing `tenantSlug` and `formSlug`
 * @returns A TenantLandingPage React element configured for the resolved tenant and published form, including computed `journeyState`, `questionCount`, `entryFormId`, `tenantId`, and any `existingJourney`
 */
async function TenantFormPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; formSlug: string }>;
}) {
  const { tenantSlug, formSlug } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    // If we somehow get here without a session, let EnsureAuth handle it
    // by returning early - it will show nothing until session is ready
    return null;
  }

  const db = knex();
  const dao = initDao(db);

  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  const publishedForm = await getPublishedFormBySlug(tenant.id, formSlug);
  if (!publishedForm) {
    notFound();
  }

  const journeySession = await db<JourneySession>("journey_session")
    .where("tenant_id", tenant.id)
    .where("entry_form_id", publishedForm.id)
    .where("user_id", session.user.id)
    .first();

  const journeyState =
    !journeySession || journeySession.status === "abandoned" ? "new" : journeySession.status;

  return (
    <TenantLandingPage
      journeyState={journeyState}
      questionCount={publishedForm.questions.length}
      entryFormId={publishedForm.id}
      tenantId={tenant.id}
      existingJourney={journeySession}
      formTitle={publishedForm.title}
      formDescription={publishedForm.description}
    />
  );
}

export default TenantFormPage;

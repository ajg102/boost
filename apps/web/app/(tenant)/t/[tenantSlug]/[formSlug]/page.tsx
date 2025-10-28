import { initDao, JourneySession, knex } from "@boost/db";
import { auth } from "auth";
import TenantLandingPage from "components/tenant/landing-page";
import { notFound } from "next/navigation";
import getPublishedFormBySlug from "services/tenants/getPublishedFormBySlug";

async function TenantFormPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; formSlug: string }>;
}) {
  const session = await auth();
  if (!session || !session.user.id) {
    notFound();
  }
  const { tenantSlug, formSlug } = await params;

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
    />
  );
}

export default TenantFormPage;

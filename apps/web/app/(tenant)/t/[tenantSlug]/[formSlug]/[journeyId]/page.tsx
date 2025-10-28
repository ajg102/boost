import { initDao, JourneySession, knex } from "@boost/db";
import { auth } from "auth";
import TenantFormWizard from "components/tenant/form-wizard";
import { notFound } from "next/navigation";
import formatAnswer from "services/forms/format-answer";
import getPublishedFormBySlug from "services/tenants/getPublishedFormBySlug";

async function TenantJourneyPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; formSlug: string; journeyId: string }>;
}) {
  const { tenantSlug, formSlug, journeyId } = await params;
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

  const publishedForm = await getPublishedFormBySlug(tenant.id, formSlug);
  if (!publishedForm) {
    notFound();
  }

  const journeySession = await db<JourneySession>("journey_session")
    .where("tenant_id", tenant.id)
    .where("entry_form_id", publishedForm.id)
    .where("user_id", session.user.id)
    .where("id", journeyId)
    .first();
  const answers: Record<string, unknown> = {};
  if (journeySession && journeySession.id) {
    const data = await db("form_answer")
      .where("journey_session_id", journeySession.id)
      .where("tenant_id", tenant.id)
      .where("form_id", publishedForm.id)
      .select("*");

    data.forEach((answer) => formatAnswer(answer, answers));
  }

  return <TenantFormWizard intakeForm={publishedForm} initialAnswers={answers} />;
}

export default TenantJourneyPage;

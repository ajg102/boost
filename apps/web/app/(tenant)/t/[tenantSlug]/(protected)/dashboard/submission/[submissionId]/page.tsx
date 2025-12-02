import { initDao, knex } from "@boost/db";
import { getSubmissionDetails } from "app/actions/submissions/getSubmissionDetails";
import { SubmissionPageWrapper } from "components/tenant/dashboard/submission-page-wrapper";
import { isErr } from "models/error/utils";
import { notFound } from "next/navigation";

interface SubmissionPageProps {
  params: Promise<{
    tenantSlug: string;
    submissionId: string;
  }>;
}

/**
 * Renders the submission details page for a given tenant and submission.
 *
 * Uses the getSubmissionDetails server action to fetch data and renders
 * it using the reusable SubmissionDetailsContent component.
 *
 * @param params - An object (awaited) that provides `tenantSlug` and `submissionId`.
 * @returns A React element representing the submission details page.
 */
export default async function SubmissionPage({ params }: SubmissionPageProps) {
  const { tenantSlug, submissionId } = await params;

  const db = knex();
  const dao = initDao(db);

  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  const result = await getSubmissionDetails({
    tenantId: tenant.id,
    submissionId,
  });

  if (isErr(result)) {
    notFound();
  }

  const data = result.data;

  return <SubmissionPageWrapper data={data} submissionId={submissionId} tenantId={tenant.id} />;
}

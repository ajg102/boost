import { getFounderActionItems } from "app/actions/founders/getFounderActionItems";
import { getFounderDocuments } from "app/actions/founders/getFounderDocuments";
import { getFounderNotes } from "app/actions/founders/getFounderNotes";
import { getFounderProfile } from "app/actions/founders/getFounderProfile";
import { getFounderSubmissions } from "app/actions/founders/getFounderSubmissions";
import { getFounderVentures } from "app/actions/founders/getFounderVentures";
import { getProposedActionItems } from "app/actions/founders/getProposedActionItems";
import { FounderPageWrapper } from "components/tenant/dashboard/founder-page-wrapper";
import { isErr } from "models/error/utils";
import { notFound } from "next/navigation";

export default async function TenantDashboardUsersUserIdPage({
  params,
}: {
  params: Promise<{ userId: string; tenantSlug: string }>;
}) {
  const { userId, tenantSlug } = await params;

  const founderProfile = await getFounderProfile({ tenantSlug, userId });
  if (isErr(founderProfile)) {
    return notFound();
  }

  const { user, profile, tenant_id } = founderProfile.data;

  // Fetch all data in parallel
  const [
    venturesResult,
    actionItemsResult,
    proposedTodosResult,
    notesResult,
    documentsResult,
    submissionsResult,
  ] = await Promise.all([
    getFounderVentures({ tenantSlug, founderProfileId: profile.id }),
    getFounderActionItems({ tenantSlug, founderProfileId: profile.id }),
    getProposedActionItems({ tenantSlug, userId }),
    getFounderNotes({ tenantId: tenant_id, founderProfileId: profile.id }),
    getFounderDocuments({ tenantSlug, founderProfileId: profile.id }),
    getFounderSubmissions({ tenantSlug, userId }),
  ]);

  // Extract data, handling errors gracefully
  const ventures = isErr(venturesResult) ? [] : venturesResult.data.ventures;
  const actionItems = isErr(actionItemsResult) ? [] : actionItemsResult.data.actionItems;
  const proposedTodos = isErr(proposedTodosResult) ? [] : proposedTodosResult.data.todos;
  const notes = isErr(notesResult) ? [] : notesResult.data;
  const documents = isErr(documentsResult) ? [] : documentsResult.data.documents;
  const submissions = isErr(submissionsResult) ? [] : submissionsResult.data.submissions;

  return (
    <FounderPageWrapper
      user={user}
      tenantId={tenant_id}
      tenantSlug={tenantSlug}
      profile={profile}
      initialData={{
        ventures,
        actionItems,
        proposedTodos,
        notes,
        documents,
        submissions,
      }}
    />
  );
}

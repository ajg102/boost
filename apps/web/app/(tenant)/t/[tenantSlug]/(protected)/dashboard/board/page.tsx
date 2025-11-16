import { initDao, knex } from "@boost/db";
import { BoardCards } from "components/tenant/dashboard/board-cards";
import { BoardHeaderWrapper } from "components/tenant/dashboard/board-header-wrapper";
import { Badge } from "components/ui/badge";
import { Card, CardContent, CardHeader } from "components/ui/card";
import { notFound } from "next/navigation";
import { getStatusColors } from "services/submissions/status-colors";

interface BoardPageProps {
  params: Promise<{
    tenantSlug: string;
  }>;
  searchParams: Promise<{
    from?: string;
    to?: string;
    search?: string;
    submissionIds?: string;
  }>;
}

interface TenantFormSubmissionStatus {
  id: string;
  tenant_id: string;
  status: string;
  label: string;
  description: string | null;
  sort_order: number;
  base_color: string;
  is_active: boolean;
  is_terminal: boolean;
  created_at: Date;
  updated_at: Date;
  archived_at: Date | null;
}

interface FormSubmissionWithDetails {
  form_submission_id: string;
  tenant_id: string;
  form_id: string;
  user_id: string;
  created_at: Date;
  status: string;
  performed_by_user_id: string;
  form_submission_status_performed_at: Date;
  form_submission_status_valid_from: Date;
  form_submission_status_valid_to: Date | null;
  user_name: string | null;
  user_email: string | null;
  form_title: string | null;
  form_slug: string | null;
}

/**
 * Renders a kanban board view of form submissions grouped by status.
 *
 * Fetches tenant statuses and form submissions with their current status,
 * then groups them into columns for a board view.
 *
 * @param params - An object (awaited) that provides `tenantSlug`.
 * @param searchParams - Query parameters for filtering (from, to, search).
 * @returns A React element representing the board view page.
 */
export default async function BoardPage({ params, searchParams }: BoardPageProps) {
  const { tenantSlug } = await params;
  const filters = await searchParams;

  const db = knex();
  const dao = initDao(db);

  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }

  // Fetch tenant statuses (ordered by sort_order)
  const tenantStatuses = await db<TenantFormSubmissionStatus>("tenant_form_submission_status")
    .where("tenant_id", tenant.id)
    .where("is_active", true)
    .whereNull("archived_at")
    .orderBy("sort_order", "asc")
    .select("*");

  // Build query for form submissions with filters
  let formSubmissionsQuery = db<FormSubmissionWithDetails>("form_submission_status_current")
    .join(
      "form_submission",
      "form_submission_status_current.form_submission_id",
      "form_submission.id"
    )
    .leftJoin("user", "form_submission.user_id", "user.id")
    .leftJoin("form", "form_submission.form_id", "form.id")
    .where("form_submission_status_current.tenant_id", tenant.id);

  // Apply date range filter
  if (filters.from) {
    formSubmissionsQuery = formSubmissionsQuery.where(
      "form_submission.created_at",
      ">=",
      filters.from
    );
  }
  if (filters.to) {
    const toDate = new Date(filters.to);
    toDate.setHours(23, 59, 59, 999); // Include the entire end date
    formSubmissionsQuery = formSubmissionsQuery.where(
      "form_submission.created_at",
      "<=",
      toDate.toISOString()
    );
  }

  // Apply user search filter
  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    formSubmissionsQuery = formSubmissionsQuery.where((builder) => {
      builder.where("user.name", "ilike", searchTerm).orWhere("user.email", "ilike", searchTerm);
    });
  }

  // Apply submission IDs filter
  if (filters.submissionIds) {
    const submissionIdList = filters.submissionIds.split(",").filter(Boolean);
    if (submissionIdList.length > 0) {
      formSubmissionsQuery = formSubmissionsQuery.whereIn(
        "form_submission_status_current.form_submission_id",
        submissionIdList
      );
    }
  }

  // Fetch form submissions with their current status and related data
  const formSubmissions =
    (await formSubmissionsQuery
      .select(
        "form_submission_status_current.*",
        "user.name as user_name",
        "user.email as user_email",
        "form.title as form_title",
        "form.slug as form_slug"
      )
      .orderBy("form_submission.created_at", "desc")) || [];

  // Group submissions by status
  const submissionsByStatus = new Map<string, FormSubmissionWithDetails[]>();

  // Initialize all status columns (even if empty)
  (tenantStatuses || []).forEach((status) => {
    submissionsByStatus.set(status.status, []);
  });

  // Identify stale submissions (non-terminal status, valid_from > 2 weeks old)
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

  const staleSubmissionIds = new Set<string>();
  const statusMap = new Map((tenantStatuses || []).map((s) => [s.status, s]));

  (formSubmissions || []).forEach((submission) => {
    const statusInfo = statusMap.get(submission.status);
    if (
      statusInfo &&
      !statusInfo.is_terminal &&
      submission.form_submission_status_valid_from &&
      new Date(submission.form_submission_status_valid_from) < twoWeeksAgo
    ) {
      staleSubmissionIds.add(submission.form_submission_id);
    }
  });

  // Group submissions into their status columns
  (formSubmissions || []).forEach((submission) => {
    const status = submission.status;
    const existing = submissionsByStatus.get(status) || [];
    submissionsByStatus.set(status, [...existing, submission]);
  });

  return (
    <div className="flex flex-col h-full overflow-hidden *:shrink-0">
      <BoardHeaderWrapper staleSubmissionIds={Array.from(staleSubmissionIds || [])} />
      <div className="flex-1 min-h-0 overflow-hidden px-4 py-4 flex flex-col">
        {tenantStatuses.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              <p className="text-sm">No statuses configured</p>
              <p className="text-xs mt-1">
                Configure statuses in tenant settings to use the board view
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex gap-4 overflow-x-auto overflow-y-hidden flex-1 min-h-0 overscroll-x-contain pb-4">
            {tenantStatuses.map((status) => {
              const submissions = submissionsByStatus.get(status.status) || [];
              const colors = getStatusColors(status.base_color);
              return (
                <div key={status.id} className="shrink-0 w-80 flex flex-col h-full">
                  <Card className="h-full flex flex-col overflow-hidden gap-0 pb-0 pt-0">
                    <CardHeader
                      className={`pb-0 shrink-0 sticky top-0 z-10 ${colors.bg} ${colors.border} border-b p-4`}
                    >
                      <div className="flex items-center justify-between">
                        <Badge
                          variant="secondary"
                          className={`text-sm font-semibold ${colors.badge}`}
                        >
                          {status.label}
                        </Badge>
                        <Badge variant="secondary" className={`text-xs ${colors.badge}`}>
                          {submissions.length}
                        </Badge>
                      </div>
                      {status.description && (
                        <p className="text-xs text-muted-foreground mt-1">{status.description}</p>
                      )}
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto space-y-2 min-h-0 px-4 pt-0">
                      {submissions.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <p className="text-xs">No submissions</p>
                        </div>
                      ) : (
                        <BoardCards
                          submissions={submissions}
                          tenantId={tenant.id}
                          staleSubmissionIds={staleSubmissionIds}
                        />
                      )}
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

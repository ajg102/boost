import type { TenantPaymentCurrent } from "@boost/types";
import { AddPaymentDialog } from "components/admin/payments/add-payment-dialog";
import { PaymentFilters } from "components/admin/payments/payment-filters";
import { PaymentsTable } from "components/admin/payments/payments-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import getTenants from "services/tenants/getTenants";

interface AdminPaymentsPageProps {
  searchParams: Promise<{
    search?: string;
    state?: string;
    active?: string;
  }>;
}

/**
 * Global admin page for viewing and managing payment plans for all tenants
 */
const AdminPaymentsPage = async ({ searchParams }: AdminPaymentsPageProps) => {
  const params = await searchParams;
  const allTenants = await getTenants();

  // Apply filters
  let filteredTenants: TenantPaymentCurrent[] = allTenants;

  // Search filter
  if (params.search) {
    const searchLower = params.search.toLowerCase();
    filteredTenants = filteredTenants.filter(
      (tenant) =>
        tenant.display_name.toLowerCase().includes(searchLower) ||
        tenant.slug.toLowerCase().includes(searchLower)
    );
  }

  // State filter
  if (params.state && params.state !== "all") {
    filteredTenants = filteredTenants.filter((tenant) => tenant.state === params.state);
  }

  // Active filter (quick filters)
  if (params.active && params.active !== "all") {
    if (params.active === "active") {
      filteredTenants = filteredTenants.filter((tenant) => tenant.state === "active");
    } else if (params.active === "suspended") {
      filteredTenants = filteredTenants.filter((tenant) => tenant.state === "suspended");
    } else if (params.active === "paid") {
      filteredTenants = filteredTenants.filter(
        (tenant) => tenant.plan === "paid" || tenant.plan === "enterprise"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payment Plans</h1>
          <p className="text-muted-foreground">
            Manage payment plans and subscription status for all tenants
          </p>
        </div>
        <AddPaymentDialog />
      </div>

      {/* Filters */}
      <PaymentFilters
        searchQuery={params.search || ""}
        stateFilter={params.state || "all"}
        activeFilter={params.active || "all"}
      />

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tenants</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allTenants.length}</div>
            <p className="text-xs text-muted-foreground">All tenants</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {allTenants.filter((t) => t.state === "active").length}
            </div>
            <p className="text-xs text-muted-foreground">Active tenants</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid Plans</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {allTenants.filter((t) => t.plan === "paid" || t.plan === "enterprise").length}
            </div>
            <p className="text-xs text-muted-foreground">Paid subscribers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Filtered Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredTenants.length}</div>
            <p className="text-xs text-muted-foreground">Matching filters</p>
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Tenant Payment Status</CardTitle>
          <CardDescription>
            View and manage payment plans for all tenants. Click on a tenant name to view details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PaymentsTable tenants={filteredTenants} />
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPaymentsPage;

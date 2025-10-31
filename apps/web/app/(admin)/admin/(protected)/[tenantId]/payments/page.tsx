import { PaymentHistoryTable } from "components/admin/payments/payment-history-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { notFound } from "next/navigation";
import getPaymentHistory from "services/tenants/getPaymentHistory";
import getTenants from "services/tenants/getTenants";

interface AdminPaymentsPageProps {
  params: Promise<{ tenantId: string }>;
}

/**
 * Admin page for viewing and managing tenant payment plan history
 */
const AdminPaymentsPage = async ({ params }: AdminPaymentsPageProps) => {
  const { tenantId } = await params;

  const [tenant] = await getTenants(tenantId);
  if (!tenant) {
    notFound();
  }

  const paymentHistory = await getPaymentHistory(tenantId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Payment Plan History</h1>
        <p className="text-muted-foreground">
          View and manage payment plans and subscription history for {tenant.display_name}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current Plan</CardTitle>
          <CardDescription>Current payment plan and subscription details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Plan</p>
              <p className="text-lg font-semibold capitalize">{tenant.plan}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">State</p>
              <p className="text-lg font-semibold capitalize">{tenant.state}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Payment Status</p>
              <p className="text-lg font-semibold capitalize">
                {tenant.payment_status || "Not set"}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Payment Provider</p>
              <p className="text-lg font-semibold">{tenant.payment_provider || "Not set"}</p>
            </div>
            {tenant.subscription_id && (
              <div className="md:col-span-2 lg:col-span-4">
                <p className="text-sm font-medium text-muted-foreground">Subscription ID</p>
                <p className="font-mono text-sm">{tenant.subscription_id}</p>
              </div>
            )}
            {tenant.billing_email && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Billing Email</p>
                <p className="text-sm">{tenant.billing_email}</p>
              </div>
            )}
            {tenant.current_period_start && tenant.current_period_end && (
              <>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Period Start</p>
                  <p className="text-sm">
                    {new Date(tenant.current_period_start).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Period End</p>
                  <p className="text-sm">
                    {new Date(tenant.current_period_end).toLocaleDateString()}
                  </p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
          <CardDescription>Complete history of plan changes and payment updates</CardDescription>
        </CardHeader>
        <CardContent>
          <PaymentHistoryTable payments={paymentHistory} />
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPaymentsPage;

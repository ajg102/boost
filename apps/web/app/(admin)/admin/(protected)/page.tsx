"use client";

import { useAdmin } from "components/admin/admin-context";
import { TenantsTable } from "components/admin/tenants-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";

const AdminPage = () => {
  const { tenants } = useAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">Manage and monitor all tenants in your platform</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tenants</CardTitle>
          <CardDescription>
            A comprehensive view of all tenants with their status, plans, and activity metrics. Use
            the search and filters to find specific tenants quickly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TenantsTable tenants={tenants} />
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPage;

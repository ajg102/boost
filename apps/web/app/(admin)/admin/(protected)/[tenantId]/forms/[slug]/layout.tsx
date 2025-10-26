import { initDao, knex } from "@boost/db";
import AddVersionButton from "components/admin/forms/add-versions-button";
import VersionsList from "components/admin/forms/versions-list";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";

const AdminFormsPage = async ({
  params,
  children,
}: {
  params: Promise<{ tenantId: string; slug: string }>;
  children: React.ReactNode;
}) => {
  const { tenantId, slug } = await params;
  const dao = initDao(knex());

  const formVersions = await dao.form.getByTenantIdAndSlug(tenantId, slug);
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Forms
            <AddVersionButton />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {formVersions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No forms found</p>
              <p className="text-xs mt-1">Create a new form to get started</p>
            </div>
          ) : (
            <VersionsList forms={formVersions} />
          )}
        </CardContent>
      </Card>
      {children}
    </div>
  );
};

export default AdminFormsPage;

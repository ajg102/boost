import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Label } from "components/ui/label";
import { Separator } from "components/ui/separator";
import { ExternalLink, FileText, Palette, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import getTenants from "services/tenants/getTenants";

// TODO: make sure we are getting the APEX set
interface AdminOverviewPageProps {
  params: Promise<{ tenantId: string }>;
}

const AdminOverviewPage = async ({ params }: AdminOverviewPageProps) => {
  const { tenantId } = await params;
  const [tenant] = await getTenants(tenantId);
  if (!tenant) {
    notFound();
  }
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Tenants</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{13}</div>
              <p className="text-xs text-muted-foreground">Org-wide</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Custom Forms</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tenant.formCount}</div>
              <p className="text-xs text-muted-foreground">For {tenant.display_name}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Programs</CardTitle>
              <Palette className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tenant.programCount}</div>
              <p className="text-xs text-muted-foreground">Active programs</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Current Tenant: {tenant.display_name}</CardTitle>
            <CardDescription>
              Subdomain: {tenant.slug}.{process.env.NEXT_PUBLIC_APEX_DOMAIN}
              <Button
                variant="link"
                className="p-0 h-auto ml-2"
                //   onClick={previewSite}
                disabled={!tenant}
              >
                <ExternalLink className="h-3 w-3" />
              </Button>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(tenant.programs || []).map((program) => (
                <Badge key={program.id} variant="secondary">
                  {program.name}
                </Badge>
              ))}
            </div>
            <Separator />
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label className="text-sm font-medium">Theme Colors</Label>
                <div className="flex gap-2 mt-2">
                  <div
                    className="h-8 w-8 rounded border"
                    style={{ backgroundColor: tenant.theme.primaryColor }}
                    title="Primary"
                  />

                  <div
                    className="h-8 w-8 rounded border"
                    style={{ backgroundColor: tenant.theme.secondaryColor }}
                    title="Secondary"
                  />
                  <div
                    className="h-8 w-8 rounded border"
                    style={{ backgroundColor: tenant.theme.accentColor }}
                    title="Accent"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Tenant Preview</CardTitle>
            <CardDescription>Preview current tenant details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">URL:</span>
                <Link
                  href={`https://${tenant.slug}.${process.env.NEXT_PUBLIC_APEX_DOMAIN}`}
                  className="text-xs bg-muted px-2 py-1 rounded"
                >
                  {tenant?.slug}.{process.env.NEXT_PUBLIC_APEX_DOMAIN}
                </Link>
              </div>
              <div className="flex gap-2">
                <div
                  className="h-6 w-6 rounded"
                  style={{ backgroundColor: tenant.theme.primaryColor }}
                />
                <div
                  className="h-6 w-6 rounded"
                  style={{ backgroundColor: tenant.theme.secondaryColor }}
                />
                <div
                  className="h-6 w-6 rounded"
                  style={{ backgroundColor: tenant.theme.accentColor }}
                />
              </div>
              <div className="text-sm text-muted-foreground">
                <p>Programs: {tenant.programs.length ?? 0}</p>
                <p>Forms: {tenant.formCount}</p>
                <p>
                  Fonts:{" "}
                  {tenant
                    ? `${tenant.theme.headingFont ?? "-"} / ${tenant.theme.bodyFont ?? "-"}`
                    : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminOverviewPage;

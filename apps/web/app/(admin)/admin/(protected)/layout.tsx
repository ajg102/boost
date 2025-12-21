import { knex } from "@boost/db";
import { DefaultForm } from "@boost/types";
import { auth } from "auth";
import { AdminProvider } from "components/admin/admin-context";
import AdminHeader from "components/admin/navigation/admin-header";
import { AdminSidebar } from "components/admin/navigation/admin-sidebar";
import { SidebarInset, SidebarProvider } from "components/ui/sidebar";
import { redirect } from "next/navigation";
import getTenants from "services/tenants/getTenants";

// This layout needs to be dynamic because it uses cookies for admin authentication
export const dynamic = "force-dynamic";

/**
 * Render the admin UI layout and enforce admin-only access.
 *
 * Redirects to `/admin/login` if there is no authenticated admin user; otherwise loads tenant data
 * and renders the admin providers, sidebar, header, and the provided `children`.
 *
 * @param children - Layout content to render for authenticated admin users
 * @returns The admin layout React tree containing providers, sidebar, header, and the provided `children`
 */
export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session || !session.user.isAdmin) {
    redirect("/admin/login");
  }

  // TODO: validate there is no subdomain or remove it from URL
  // HINT: explore middleware to handle this

  const tenants = await getTenants();
  const db = knex();
  const defaultForms = await db<DefaultForm>("default_form").select("id", "name", "version").where("is_active", true).orderBy([
    { column: 'name', order: 'asc' },
    { column: 'version', order: 'desc' },
  ]);

  // Create a performant key based on tenant IDs, form counts, and program counts to ensure re-render on data changes
  const sidebarKey = tenants.map((t) => `${t.id}-${t.formCount}-${t.programCount}`).join("|");

  return (
    <AdminProvider initialTenants={tenants} defaultForms={defaultForms}>
      <SidebarProvider>
        <AdminSidebar key={sidebarKey} forms={tenants.flatMap((t) => t.forms) || []} />
        <SidebarInset>
          <AdminHeader />
          <div className="min-h-screen bg-background">
            <div className="container mx-auto px-6 py-8">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </AdminProvider>
  );
}

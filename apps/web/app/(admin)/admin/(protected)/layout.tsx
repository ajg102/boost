import { auth } from "auth";
import { AdminProvider } from "components/admin/admin-context";
import AdminHeader from "components/admin/navigation/admin-header";
import { AdminSidebar } from "components/admin/navigation/admin-sidebar";
import { SidebarInset, SidebarProvider } from "components/ui/sidebar";
import { SessionProvider } from "next-auth/react";
import { redirect } from "next/navigation";
import getTenants from "services/tenants/getTenants";

// This layout needs to be dynamic because it uses cookies for admin authentication
export const dynamic = "force-dynamic";

/**
 * Server-side layout that restricts access to authenticated admin users.
 *
 * Verifies the `admin_token` cookie and redirects to `/admin/login` if the token
 * is missing or invalid. When verification succeeds, renders the provided `children`.
 *
 * @param children - Layout content to render for authenticated admin users.
 * @returns The `children` wrapped in a fragment when authentication passes.
 */
export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session || !session.user.isAdmin) {
    redirect("/admin/login");
  }
  const tenants = await getTenants();

  // Create a performant key based on tenant IDs, form counts, and program counts to ensure re-render on data changes
  const sidebarKey = tenants.map((t) => `${t.id}-${t.formCount}-${t.programCount}`).join("|");

  return (
    <SessionProvider refetchOnWindowFocus={true}>
      <AdminProvider initialTenants={tenants}>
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
    </SessionProvider>
  );
}

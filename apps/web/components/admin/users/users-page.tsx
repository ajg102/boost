"use client";

import { TenantUser } from "app/actions/admin/users/listUsers";
import { removeUser } from "app/actions/admin/users/removeUser";
import { updateUserRole } from "app/actions/admin/users/updateUserRole";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AddUserDialog } from "./add-user-dialog";
import { UsersTable } from "./users-table";

interface UsersPageProps {
  tenantId: string;
  initialUsers: TenantUser[];
}

/**
 * Render a user management interface for a specific tenant.
 *
 * Manages local user state and provides controls to add users, change roles, and remove users, while showing success/error toasts and refreshing navigation after changes.
 *
 * @param tenantId - The tenant identifier for which users are managed
 * @param initialUsers - Initial list of users for the tenant
 * @returns The UsersPage React element containing the user management UI
 */
export function UsersPage({ tenantId, initialUsers }: UsersPageProps) {
  const router = useRouter();
  const [users, setUsers] = useState<TenantUser[]>(initialUsers);
  const [isPending, startTransition] = useTransition();

  const handleRoleChange = async (
    userId: string,
    newRole: "owner" | "editor" | "viewer",
    oldRole: "owner" | "editor" | "viewer"
  ) => {
    startTransition(async () => {
      const result = await updateUserRole({
        tenantId,
        userId,
        role: newRole,
        oldRole,
      });

      if (result.ok) {
        setUsers((prev) => prev.map((u) => (u.userId === userId ? { ...u, role: newRole } : u)));
        // Find user for toast message - use current state before update
        const user = users.find((u) => u.userId === userId);
        toast.success("User role updated", {
          description: `${user?.email || "User"}'s role changed from ${oldRole} to ${newRole}`,
        });
        router.refresh();
      } else {
        toast.error(result.error.message, {
          description: result.error.correlationId
            ? `Request ID: ${result.error.correlationId}`
            : undefined,
          dismissible: true,
        });
      }
    });
  };

  const handleRemove = async (userId: string) => {
    if (!confirm("Are you sure you want to remove this user?")) return;

    const userToRemove = users.find((u) => u.userId === userId);
    if (!userToRemove) {
      toast.error("User not found");
      return;
    }
    const role = userToRemove.role as "owner" | "editor" | "viewer";

    startTransition(async () => {
      const result = await removeUser({
        tenantId,
        userId,
        role,
      });

      if (result.ok) {
        toast.success("User removed successfully", {
          description: `${userToRemove?.email || "User"} has been removed from this tenant`,
        });
        router.refresh();
        setUsers((prev) => prev.filter((u) => u.userId !== userId));
      } else {
        toast.error(result.error.message, {
          description: result.error.correlationId
            ? `Request ID: ${result.error.correlationId}`
            : undefined,
          dismissible: true,
        });
      }
    });
  };

  const handleUserAdded = (user: TenantUser) => {
    setUsers((prev) => [...prev, user]);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                User Management
              </CardTitle>
              <CardDescription>Manage users and their permissions for this tenant</CardDescription>
            </div>
            <AddUserDialog tenantId={tenantId} onUserAdded={handleUserAdded} />
          </div>
        </CardHeader>
        <CardContent>
          <UsersTable
            users={users}
            onRoleChange={handleRoleChange}
            onRemove={handleRemove}
            disabled={isPending}
          />
        </CardContent>
      </Card>
    </div>
  );
}
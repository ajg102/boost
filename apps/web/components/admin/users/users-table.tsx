"use client";

import { TenantUser } from "app/actions/admin/users/listUsers";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "components/ui/table";
import { Users } from "lucide-react";
import { UserRow } from "./user-row";

interface UsersTableProps {
  users: TenantUser[];
  onRoleChange: (
    userId: string,
    newRole: "owner" | "editor" | "viewer",
    oldRole: "owner" | "editor" | "viewer"
  ) => void;
  onRemove: (userId: string) => void;
  disabled?: boolean;
}

/**
 * Render a users table with columns for Name, Email, Role, and Actions, or show an empty-state placeholder when there are no users.
 *
 * @param users - Array of tenant users to display
 * @param onRoleChange - Callback invoked when a user's role is changed: (userId, newRole, oldRole)
 * @param onRemove - Callback invoked to remove a user: (userId)
 * @param disabled - When true, disables per-row interactions
 * @returns The table of users when `users` is non-empty, otherwise an empty-state placeholder
 */
export function UsersTable({ users, onRoleChange, onRemove, disabled }: UsersTableProps) {
  if (users.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p className="text-sm">No users found</p>
        <p className="text-xs mt-1">Add a user to get started</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <UserRow
            key={user.userId}
            user={user}
            onRoleChange={onRoleChange}
            onRemove={onRemove}
            disabled={disabled}
          />
        ))}
      </TableBody>
    </Table>
  );
}
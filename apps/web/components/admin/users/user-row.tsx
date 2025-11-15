"use client";

import { TenantUser } from "app/actions/admin/users/listUsers";
import { Button } from "components/ui/button";
import { TableCell, TableRow } from "components/ui/table";
import { Trash2 } from "lucide-react";
import { UserRoleSelect } from "./user-role-select";

interface UserRowProps {
  user: TenantUser;
  onRoleChange: (
    userId: string,
    newRole: "owner" | "editor" | "viewer",
    oldRole: "owner" | "editor" | "viewer"
  ) => void;
  onRemove: (userId: string) => void;
  disabled?: boolean;
}

/**
 * Render a table row displaying a tenant user's name, email, role selector, and remove button.
 *
 * @param user - The tenant user to display.
 * @param onRoleChange - Called when the user's role changes with arguments `(userId, newRole, oldRole)`.
 * @param onRemove - Called when the remove button is clicked with the user's `userId`.
 * @param disabled - If true, disables the role selector and remove button.
 * @returns The table row element representing the given user.
 */
export function UserRow({ user, onRoleChange, onRemove, disabled }: UserRowProps) {
  return (
    <TableRow>
      <TableCell className="font-medium">{user.name || "—"}</TableCell>
      <TableCell>{user.email || "—"}</TableCell>
      <TableCell>
        <UserRoleSelect
          role={user.role}
          onRoleChange={(newRole) => onRoleChange(user.userId, newRole, user.role)}
          disabled={disabled}
        />
      </TableCell>
      <TableCell className="text-right">
        <Button variant="ghost" size="sm" onClick={() => onRemove(user.userId)} disabled={disabled}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}
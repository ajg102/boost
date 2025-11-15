"use client";

import { Badge } from "components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "components/ui/dropdown-menu";
import { cn } from "lib/utils";
import { ChevronDown } from "lucide-react";

const getRoleBadgeVariant = (role: string) => {
  switch (role) {
    case "owner":
      return "default";
    case "editor":
      return "secondary";
    case "viewer":
      return "outline";
    default:
      return "outline";
  }
};

interface UserRoleSelectProps {
  role: "owner" | "editor" | "viewer";
  onRoleChange: (newRole: "owner" | "editor" | "viewer") => void;
  disabled?: boolean;
}

/**
 * Renders a dropdown control showing the current user role and allowing switching between Owner, Editor, and Viewer.
 *
 * @param role - Current user role ("owner", "editor", or "viewer")
 * @param onRoleChange - Callback invoked with the selected role when a different role is chosen
 * @param disabled - If true, disables the control and prevents interaction
 * @returns A React element representing the role selection dropdown
 */
export function UserRoleSelect({ role, onRoleChange, disabled }: UserRoleSelectProps) {
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none",
            !disabled && "hover:opacity-80 transition-opacity"
          )}
          disabled={disabled}
        >
          <Badge variant={getRoleBadgeVariant(role)} className="cursor-pointer">
            {roleLabel}
            <ChevronDown className="h-3 w-3 ml-1 opacity-70" />
          </Badge>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onClick={() => onRoleChange("owner")} disabled={role === "owner"}>
          Owner
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onRoleChange("editor")} disabled={role === "editor"}>
          Editor
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onRoleChange("viewer")} disabled={role === "viewer"}>
          Viewer
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
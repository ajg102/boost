"use client";

import { backfillFGA } from "app/actions/admin/scripts/backfillFGA";
import { setFGASysAccess } from "app/actions/admin/scripts/setFGASysAccess";
import { Button } from "components/ui/button";
import { toast } from "sonner";

export default function ScriptsPage() {
  const fgaSet = async () => {
    if (
      !confirm(
        "Are you sure you want to grant super_admin access to all admin users in the system?"
      )
    ) {
      return;
    }
    const result = await setFGASysAccess();
    if (result.ok) {
      toast.success("FGA Sys Access set successfully");
    } else {
      toast.error("Failed to set FGA Sys Access");
    }
  };

  const fgaBackfill = async () => {
    if (!confirm("Are you sure you want to grant global access to all tenants in the system?")) {
      return;
    }
    const result = await backfillFGA();
    if (result.ok) {
      toast.success("FGA Backfill completed successfully");
    } else {
      toast.error("Failed to backfill FGA");
    }
  };
  return (
    <div>
      <h1>Scripts</h1>
      <Button onClick={fgaSet}>Set FGA Sys Access</Button>
      <Button onClick={fgaBackfill}>Backfill FGA Sys Access</Button>
    </div>
  );
}

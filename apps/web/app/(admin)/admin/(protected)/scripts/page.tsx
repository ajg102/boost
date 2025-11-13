"use client";

import { setFGASysAccess } from "app/actions/admin/scripts/setFGASysAccess";
import { Button } from "components/ui/button";
import { toast } from "sonner";

export default function ScriptsPage() {
  const fgaSet = async () => {
    const result = await setFGASysAccess();
    if (result.ok) {
      toast.success("FGA Sys Access set successfully");
    } else {
      toast.error("Failed to set FGA Sys Access");
    }
  };
  return (
    <div>
      <h1>Scripts</h1>
      <Button onClick={fgaSet}>Set FGA Sys Access</Button>
    </div>
  );
}

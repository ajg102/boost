"use client";

import { handleCandidateStatus } from "app/actions/admin/programDiscovery/handleCandidateStatus";
import { useTransition } from "react";
import { toast } from "sonner";

export function useCandidateStatusAction() {
  const [isPending, startTransition] = useTransition();

  const updateCandidateStatus = (formData: FormData) => {
    startTransition(async () => {
      const result = await handleCandidateStatus(formData);

      if (result.ok) {
        toast.success("Candidate status updated successfully");
      } else {
        toast.error(result.error.message || "Failed to update candidate status");
      }
    });
  };

  return {
    updateCandidateStatus,
    isPending,
  };
}

import type { FieldDescriptor, TargetDescriptor } from "@boost/integrations";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";

export function useTargets(connectionId: string) {
  return useQuery({
    enabled: !!connectionId,
    queryKey: ["integration-targets", connectionId],
    queryFn: async () => {
      const res = await fetch(`/api/integrations/connections/${connectionId}/targets`);
      if (!res.ok) throw new Error("Failed to load targets");
      const parsed = await res.json();
      return parsed.data as TargetDescriptor[];
    },
  });
}

export function useFields(connectionId: string, targetId?: string) {
  return useQuery({
    enabled: !!connectionId && !!targetId,
    queryKey: ["integration-fields", connectionId, targetId],
    queryFn: async () => {
      const res = await fetch(
        `/api/integrations/connections/${connectionId}/targets/${encodeURIComponent(
          targetId!
        )}/fields`
      );
      if (!res.ok) throw new Error("Failed to load fields");
      const parsed = await res.json();
      return parsed.data as FieldDescriptor[];
    },
  });
}

export interface FormQuestion {
  question_key: string;
  label: string;
}

export interface FormQuestionsData {
  formTitle: string;
  formId: string;
  questions: FormQuestion[];
}

/**
 * Fetches the published intake form questions for the current tenant
 */
export function useFormQuestions(formId: string) {
  const params = useParams<{ tenantSlug: string }>();

  return useQuery({
    enabled: !!formId && !!params.tenantSlug,
    queryKey: ["form-questions", params.tenantSlug, formId],
    queryFn: async () => {
      const res = await fetch(
        `/api/integrations/form-questions?tenantSlug=${params.tenantSlug}&formId=${formId}`
      );
      if (!res.ok) throw new Error("Failed to load form questions");
      const parsed = await res.json();
      return parsed.data as FormQuestionsData;
    },
  });
}

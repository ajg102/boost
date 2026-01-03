"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import createIntegration from "app/actions/integrations/createIntegration";
import { FieldMappingStep } from "components/integrations/field-mapping-step";
import { IntegrationConfigurationForm } from "components/integrations/integration-configuration-form";
import { IntegrationPreviewStep } from "components/integrations/integration-preview-step";
import { useIntegrations } from "components/integrations/integrations-context";
import { Button } from "components/ui/button";
import { Card, CardContent } from "components/ui/card";
import { useUnsavedChanges } from "hooks/use-unsaved-changes";
import { QueryProvider } from "lib/react-query/query-provider";
import { ChevronLeft, ChevronRight, SaveIcon } from "lucide-react";
import { isErr } from "models/error/utils";
import {
  IntegrationConfigurationFormData,
  integrationConfigurationSchema,
} from "models/tenant/integrations.zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

const TOTAL_STEPS = 3;

function TenantDashboardIntegrationsNewPage() {
  const router = useRouter();
  const { connections, forms } = useIntegrations();
  const handleBack = () => {
    router.back();
  };
  const [step, setStep] = useState(1);

  const form = useForm({
    resolver: zodResolver(integrationConfigurationSchema),
    defaultValues: {
      name: "",
      triggerEvent: "Form Submission",
      formId: "intake", // Pre-selected to Intake Form
      connectionId: "",
      targetId: "",
      mappings: [],
    },
    mode: "onChange",
  });

  const mappingRows = useFieldArray({
    control: form.control,
    name: "mappings",
  });

  // Track unsaved changes
  const hasUnsavedChanges = form.formState.isDirty;
  useUnsavedChanges({ hasUnsavedChanges });

  const handleStepChange = async (action: "next" | "previous") => {
    if (action === "next") {
      if (step === 1) {
        const valid = await form.trigger([
          "name",
          "triggerEvent",
          "formId",
          "connectionId",
          "targetId",
        ]);
        if (!valid) {
          return;
        }
      } else if (step === 2) {
        const valid = await form.trigger(["mappings"]);
        if (!valid) {
          return;
        }
      } else {
        const valid = await form.trigger();
        if (!valid) {
          return;
        }
      }
      setStep(Math.min(step + 1, TOTAL_STEPS));
    } else {
      setStep(Math.max(step - 1, 1));
    }
  };

  const handleCreateIntegration = async (values: IntegrationConfigurationFormData) => {
    const result = await createIntegration(values);
    if (isErr(result)) {
      toast.error(result.error.message);
      return;
    }
    toast.success("Integration created successfully");
    router.push(`/dashboard/integrations`);
  };

  return (
    <QueryProvider>
      <div>
        <header className="sticky top-0 z-10 w-full border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60 transition-colors duration-200">
          <div className="flex items-center gap-4 px-4 py-3">
            <Button variant="ghost" size="sm" onClick={handleBack} className="shrink-0">
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="flex-1 min-w-0">
              <h1>Create New Integration</h1>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span
                  className={`h-2 w-2 rounded-full ${step >= 1 ? "bg-blue-600" : "bg-gray-300"}`}
                ></span>
                <span
                  className={`h-2 w-2 rounded-full ${step >= 2 ? "bg-blue-600" : "bg-gray-300"}`}
                ></span>
                <span
                  className={`h-2 w-2 rounded-full ${step >= 3 ? "bg-blue-600" : "bg-gray-300"}`}
                ></span>
              </div>
            </div>

            <div className="flex items-center gap-2 justify-end">
              <Button
                variant="ghost"
                size="sm"
                disabled={step === 1}
                onClick={() => handleStepChange("previous")}
                className="shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous Step
              </Button>
              {step < TOTAL_STEPS ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleStepChange("next")}
                  className="shrink-0"
                >
                  Next Step
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  onClick={form.handleSubmit(handleCreateIntegration)}
                  className="shrink-0"
                >
                  <SaveIcon className="h-4 w-4" />
                  Create Integration
                </Button>
              )}
            </div>
          </div>
        </header>
        <div className="container mx-auto max-w-6xl px-4 py-8">
          {step === 1 && (
            <Card>
              <CardContent className="p-0">
                <IntegrationConfigurationForm form={form} forms={forms} connections={connections} />
              </CardContent>
            </Card>
          )}
          {step === 2 && <FieldMappingStep form={form} mappingRows={mappingRows} />}
          {step === 3 && <IntegrationPreviewStep form={form} />}
        </div>
      </div>
    </QueryProvider>
  );
}

export default TenantDashboardIntegrationsNewPage;

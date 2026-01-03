"use client";

import type { FieldDescriptor } from "@boost/integrations";
import { testIntegration } from "app/actions/integrations/testIntegration";
import { useIntegrations } from "components/integrations/integrations-context";
import { useFields } from "components/integrations/mapping-hooks";
import { Alert, AlertDescription } from "components/ui/alert";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { cn } from "lib/utils";
import { CheckCircle2, Loader2, Play, XCircle } from "lucide-react";
import { isErr } from "models/error/utils";
import type { IntegrationConfigurationFormData } from "models/tenant/integrations.zod";
import { useMemo, useState } from "react";
import type { UseFormReturn } from "react-hook-form";

export interface IntegrationPreviewStepProps {
  form: UseFormReturn<IntegrationConfigurationFormData>;
}

/**
 * Generates a default value for a field based on its data type
 */
function getDefaultValueForDataType(
  dataType: FieldDescriptor["dataType"],
  fieldId: string,
  options?: { value: string; label: string }[]
): string | number | boolean | string[] {
  switch (dataType) {
    case "string":
      return `Sample ${fieldId}`;
    case "number":
      return 123;
    case "boolean":
      return true;
    case "date":
      return new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    case "datetime":
      return new Date().toISOString();
    case "email":
      return "test@example.com";
    case "phone":
      return "+1-555-123-4567";
    case "url":
      return "https://example.com";
    case "enum":
      return options && options.length > 0 ? options[0].value : "option1";
    case "multi_enum":
      return options && options.length > 0 ? [options[0].value] : ["option1"];
    case "json":
      return JSON.stringify({ key: "value" });
    default:
      return `Sample ${fieldId}`;
  }
}

/**
 * Builds the test event payload from the form mappings
 */
function buildTestEventPayload(
  mappings: IntegrationConfigurationFormData["mappings"],
  fields: FieldDescriptor[]
): Record<string, any> {
  const payload: Record<string, any> = {};

  for (const mapping of mappings) {
    if (!mapping.targetFieldId) continue;

    const field = fields.find((f) => f.id === mapping.targetFieldId);
    if (!field) continue;

    let value: any;

    // Use static value if provided
    if (mapping.valueSource.type === "static" && mapping.valueSource.value) {
      value = mapping.valueSource.value;
      // Try to convert to appropriate type
      if (field.dataType === "number") {
        value = Number(value) || value;
      } else if (field.dataType === "boolean") {
        value = value === "true" || value === "1";
      }
    } else {
      // Use default based on data type
      value = getDefaultValueForDataType(field.dataType, field.id, field.options);
    }

    payload[mapping.targetFieldId] = value;
  }

  return payload;
}

export function IntegrationPreviewStep({ form }: IntegrationPreviewStepProps) {
  const connectionId = form.watch("connectionId");
  const targetId = form.watch("targetId");
  const mappings = form.watch("mappings");
  const { connections } = useIntegrations();

  const { data: fields, isLoading: isLoadingFields } = useFields(connectionId, targetId);
  const [testResult, setTestResult] = useState<{ success: boolean; message?: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const connectionName = connections.find((c) => c.id === connectionId)?.name || "Connection";

  // Build the test event payload
  const testPayload = useMemo(() => {
    if (!fields || fields.length === 0 || !mappings || mappings.length === 0) {
      return null;
    }
    return buildTestEventPayload(mappings, fields);
  }, [mappings, fields]);

  const handleTest = async () => {
    if (!testPayload) return;

    setIsTesting(true);
    setTestResult(null);

    try {
      const result = await testIntegration({
        connectionId,
        targetId,
        payload: testPayload,
      });

      if (isErr(result)) {
        setTestResult({
          success: false,
          message: result.error.message,
        });
      } else {
        setTestResult({
          success: true,
          message: result.data.message,
        });
      }
    } finally {
      setIsTesting(false);
    }
  };

  if (isLoadingFields) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center text-gray-500">Loading fields...</div>
        </CardContent>
      </Card>
    );
  }

  if (!fields || fields.length === 0) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center text-gray-500">
            Please complete steps 1 and 2 to preview the integration.
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!mappings || mappings.length === 0) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center text-gray-500">
            Please add field mappings in step 2 to preview the integration.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Preview Test Event</CardTitle>
          <CardDescription>
            Review the test event payload that will be sent to {connectionName}. Static values you
            provided will be used; other fields will use default values based on their data types.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Test Payload Preview */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Test Event Payload</h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 overflow-x-auto">
              <pre className="text-xs text-gray-700 whitespace-pre-wrap">
                {testPayload ? JSON.stringify(testPayload, null, 2) : "No payload available"}
              </pre>
            </div>
          </div>

          {/* Field Mappings Summary */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Field Mappings</h3>
            <div className="space-y-2">
              {mappings.map((mapping) => {
                const field = fields.find((f) => f.id === mapping.targetFieldId);
                if (!field) return null;

                const value =
                  mapping.valueSource.type === "static" && mapping.valueSource.value
                    ? mapping.valueSource.value
                    : getDefaultValueForDataType(field.dataType, field.id, field.options);

                return (
                  <div
                    key={mapping.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200"
                  >
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">{field.label}</div>
                      <div className="text-xs text-gray-500">
                        {field.id} • {field.dataType}
                        {mapping.valueSource.type === "static" && (
                          <span className="ml-2 text-blue-600">(Static Value)</span>
                        )}
                      </div>
                    </div>
                    <div className="text-sm text-gray-700 font-mono">
                      {typeof value === "object" ? JSON.stringify(value) : String(value)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Test Button */}
          <div className="flex justify-end">
            <Button
              onClick={handleTest}
              disabled={isTesting || !testPayload}
              size="lg"
              className={cn(
                testResult?.success === true && "bg-green-500 hover:bg-green-600",
                testResult?.success === false && "bg-red-500 hover:bg-red-600"
              )}
            >
              {isTesting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : testResult?.success ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-white" />
                  Test Successful
                </>
              ) : testResult?.success === false ? (
                <>
                  <XCircle className="h-4 w-4 text-white" />
                  Test Failed
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Test Integration
                </>
              )}
            </Button>
          </div>

          {/* Test Result */}
          {testResult && (
            <Alert variant={testResult.success ? "default" : "destructive"}>
              {testResult.success ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-red-600" />
              )}
              <AlertDescription>{testResult.message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

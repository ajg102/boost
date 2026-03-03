"use client";

import { useIntegrations } from "components/integrations/integrations-context";
import {
  useFields,
  useFormQuestions,
  type FormQuestion,
} from "components/integrations/mapping-hooks";
import { TargetFieldCombobox } from "components/integrations/target-field-combobox";
import { Button } from "components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Textarea } from "components/ui/textarea";
import { FileText, Plus, Settings, Trash2 } from "lucide-react";
import type { IntegrationConfigurationFormData } from "models/tenant/integrations.zod";
import { useEffect, useMemo } from "react";
import type { UseFieldArrayReturn, UseFormReturn } from "react-hook-form";
import { v4 } from "uuid";

export interface FieldMappingStepProps {
  form: UseFormReturn<IntegrationConfigurationFormData>;
  mappingRows: UseFieldArrayReturn<IntegrationConfigurationFormData, "mappings">;
}

export function FieldMappingStep({ form, mappingRows }: FieldMappingStepProps) {
  const connectionId = form.watch("connectionId");
  const targetId = form.watch("targetId");
  const formId = form.watch("formId");
  const { connections } = useIntegrations();

  const { data: fields, isLoading: isLoadingFields } = useFields(connectionId, targetId);
  const { data: formData, isLoading: isLoadingQuestions } = useFormQuestions(formId);

  const { fields: mappings, append, remove } = mappingRows;

  const formQuestions = formData?.questions;
  const formTitle = formData?.formTitle || "Intake Form";
  const connectionName = connections.find((c) => c.id === connectionId)?.name || "Connection";

  // Compute used target field IDs once for all mappings
  const currentMappings = form.watch("mappings");
  const usedTargetIdsByIndex = useMemo(() => {
    if (!currentMappings || currentMappings.length === 0) return {};
    const result: Record<number, string[]> = {};
    currentMappings.forEach((_, index) => {
      const usedIds = currentMappings
        .map((m, idx) => (idx !== index ? m.targetFieldId : null))
        .filter((id): id is string => !!id);
      result[index] = usedIds;
    });
    return result;
  }, [currentMappings]);

  const addMapping = () => {
    append({
      id: v4(),
      sourceFieldKey: "",
      targetFieldId: "",
      targetFieldDataType: "",
      valueSource: {
        type: "form_field",
        key: "",
      },
    });
  };

  // Auto-create mappings for required fields when fields are loaded
  useEffect(() => {
    if (!fields || fields.length === 0) {
      return; // Don't auto-create if fields aren't loaded
    }

    const currentMappings = form.getValues("mappings") || [];
    if (currentMappings.length > 0) {
      return; // Don't auto-create if mappings already exist
    }

    const requiredFields = fields.filter((f) => f.required);
    if (requiredFields.length === 0) {
      return; // No required fields to pre-create
    }

    // Create mappings for all required fields
    const newMappings = requiredFields.map((field) => ({
      id: v4(),
      sourceFieldKey: field.id,
      targetFieldId: field.id,
      targetFieldDataType: field.dataType,
      valueSource: {
        type: "form_field" as const,
        key: "",
      },
    }));

    if (newMappings.length > 0) {
      // Set all required field mappings at once
      form.setValue("mappings", newMappings);
    }
  }, [fields, form]);

  useEffect(() => {
    if (formData?.formId) {
      form.setValue("formId", formData.formId);
    }
  }, [formData]);

  return (
    <Form {...form}>
      <div className="flex h-[600px]">
        {/* Left: Source Preview (Form) */}
        <div className="w-1/3 border-r border-gray-200 bg-gray-50 p-6 overflow-y-auto">
          <h3 className="text-sm font-bold text-gray-500 uppercase mb-4 flex items-center gap-2">
            <FileText size={14} /> Source: {formTitle}
          </h3>
          {isLoadingQuestions ? (
            <div className="text-sm text-gray-500">Loading form questions...</div>
          ) : formQuestions && formQuestions.length > 0 ? (
            <div className="space-y-2">
              {formQuestions.map((question: FormQuestion) => (
                <div
                  key={question.question_key}
                  className="bg-white p-3 rounded border border-gray-200 shadow-sm flex items-center justify-between group"
                >
                  <div>
                    <div className="text-sm font-medium text-gray-700">{question.label}</div>
                    <div className="text-xs text-gray-400 font-mono">{`{{${question.question_key}}}`}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-gray-500">No form questions found</div>
          )}
          <div className="mt-6 p-4 bg-blue-50 text-blue-800 text-xs rounded border border-blue-100">
            💡 Tip: You can select these fields in the dropdowns on the right.
          </div>
        </div>

        {/* Right: Destination Mapping */}
        <div className="flex-1 p-6 overflow-y-auto">
          <h3 className="text-sm font-bold text-gray-500 uppercase mb-4 flex items-center gap-2">
            <Settings size={14} /> Destination: {connectionName}
          </h3>

          {isLoadingFields ? (
            <div className="text-sm text-gray-500">Loading connection fields...</div>
          ) : !fields || fields.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              Please select a valid target in Step 1 to load fields.
            </div>
          ) : (
            <div className="space-y-4">
              {mappings.length === 0 && (
                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm text-gray-500">
                    No mappings configured. Add a mapping to get started.
                  </div>
                  <Button type="button" onClick={addMapping} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Mapping
                  </Button>
                </div>
              )}
              {mappings.map((mapping, index) => {
                const selectedTargetField = fields?.find(
                  (f) => f.id === form.watch(`mappings.${index}.targetFieldId`)
                );

                // Get used target IDs for this mapping index (pre-computed)
                const usedTargetIds = usedTargetIdsByIndex[index] || [];

                return (
                  <div
                    key={mapping.id}
                    className="p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-300 transition-colors space-y-4"
                  >
                    {/* Target Field Selection - Full Width */}
                    <FormField
                      control={form.control}
                      name={`mappings.${index}.targetFieldId`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">
                            {selectedTargetField?.label || "Target Field"}
                          </FormLabel>
                          <FormControl>
                            <TargetFieldCombobox
                              fields={fields || []}
                              value={field.value || ""}
                              onValueChange={(value) => {
                                field.onChange(value);
                                // Update id and sourceFieldKey when target field changes
                                const selectedField = fields?.find((f) => f.id === value);
                                if (selectedField) {
                                  form.setValue(`mappings.${index}.id`, selectedField.id);
                                  form.setValue(
                                    `mappings.${index}.sourceFieldKey`,
                                    selectedField.id
                                  );
                                  form.setValue(
                                    `mappings.${index}.targetFieldDataType`,
                                    selectedField.dataType
                                  );
                                }
                              }}
                              placeholder="-- Select Target Field --"
                              disabledFields={usedTargetIds}
                            />
                          </FormControl>
                          {selectedTargetField && (
                            <div className="text-xs text-gray-500 mt-1">
                              Type: {selectedTargetField.dataType}
                              {selectedTargetField.required && " • Required"}
                            </div>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Value Selection - Value Type and Source Field in Same Row */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Value Type Selection */}
                      <FormField
                        control={form.control}
                        name={`mappings.${index}.valueSource.type`}
                        render={({ field }) => (
                          <FormItem className="self-start">
                            <FormLabel className="text-sm">Value Type</FormLabel>
                            <FormControl>
                              <Select
                                value={field.value}
                                onValueChange={(value) => {
                                  field.onChange(value);
                                  // Reset value source based on type
                                  if (value === "form_field") {
                                    form.setValue(`mappings.${index}.valueSource`, {
                                      type: "form_field",
                                      key: "",
                                    } as const);
                                  } else if (value === "static") {
                                    form.setValue(`mappings.${index}.valueSource`, {
                                      type: "static",
                                      value: "",
                                    } as const);
                                  } else if (value === "template") {
                                    form.setValue(`mappings.${index}.valueSource`, {
                                      type: "template",
                                      template: "",
                                    } as const);
                                  }
                                  // Trigger validation to clear any previous errors
                                  form.trigger(`mappings.${index}.valueSource`);
                                }}
                              >
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Select value type..." />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="form_field">Form Field</SelectItem>
                                  <SelectItem value="static">Static Value</SelectItem>
                                  <SelectItem value="template">Template</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Value Source Input - Based on Type */}
                      {form.watch(`mappings.${index}.valueSource.type`) === "form_field" && (
                        <FormField
                          control={form.control}
                          name={`mappings.${index}.valueSource.key`}
                          render={({ field }) => (
                            <FormItem className="self-start">
                              <FormLabel className="text-sm">Source Field</FormLabel>
                              <FormControl>
                                <Select value={field.value || ""} onValueChange={field.onChange}>
                                  <SelectTrigger className="w-full">
                                    <SelectValue placeholder="-- Select Form Field --" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectGroup>
                                      <SelectLabel>Form Fields</SelectLabel>
                                      {formQuestions?.map((question: FormQuestion) => (
                                        <SelectItem
                                          key={question.question_key}
                                          value={`answers.${question.question_key}`}
                                        >
                                          {question.label}
                                        </SelectItem>
                                      ))}
                                    </SelectGroup>
                                    <SelectGroup>
                                      <SelectLabel>System Fields</SelectLabel>
                                      <SelectItem value="meta.viewSubmissionUrl">
                                        Submission Link
                                      </SelectItem>
                                      <SelectItem value="meta.submittedAt">Submitted At</SelectItem>
                                      <SelectItem value="user.id">User ID</SelectItem>
                                      <SelectItem value="user.firstName">
                                        User First Name
                                      </SelectItem>
                                      <SelectItem value="user.lastName">User Last Name</SelectItem>
                                      <SelectItem value="user.name">User Name</SelectItem>
                                      <SelectItem value="user.email">User Email</SelectItem>

                                      <SelectItem value="meta.journeySessionId">
                                        Journey ID
                                      </SelectItem>
                                      <SelectItem value="meta.formSubmissionId">
                                        Form Submission ID
                                      </SelectItem>
                                      <SelectItem value="meta.tenantId">Tenant ID</SelectItem>
                                      <SelectItem value="form.id">Form ID</SelectItem>
                                      <SelectItem value="form.version">Form Version</SelectItem>
                                      <SelectItem value="form.title">Form Title</SelectItem>
                                      <SelectItem value="form.description">
                                        Form Description
                                      </SelectItem>
                                    </SelectGroup>
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {form.watch(`mappings.${index}.valueSource.type`) === "static" && (
                        <FormField
                          control={form.control}
                          name={`mappings.${index}.valueSource.value`}
                          render={({ field }) => (
                            <FormItem className="self-start">
                              <FormLabel className="text-sm">Static Value</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="Enter static value..."
                                  className="w-full"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {form.watch(`mappings.${index}.valueSource.type`) === "template" && (
                        <FormField
                          control={form.control}
                          name={`mappings.${index}.valueSource.template`}
                          render={({ field }) => (
                            <FormItem className="self-start">
                              <FormLabel className="text-sm">Template</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="e.g., {{business_name}} - {{user.email}}"
                                  className="font-mono text-sm w-full"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-end pt-2">
                      {selectedTargetField?.required ? (
                        <span className="text-xs text-gray-500 italic">
                          Required field - cannot be removed
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => remove(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}

              {mappings.length > 0 && (
                <div className="pt-4">
                  <Button type="button" onClick={addMapping} variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Another Mapping
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Form>
  );
}

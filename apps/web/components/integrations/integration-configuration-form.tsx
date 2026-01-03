"use client";

import { Play } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { IntegrationConfigurationFormData } from "models/tenant/integrations.zod";
import { IntegrationConnection, IntegrationForm } from "./integrations-context";
import { useTargets } from "./mapping-hooks";

export interface IntegrationConfigurationFormProps {
  form: UseFormReturn<IntegrationConfigurationFormData>;
  connections: IntegrationConnection[];
  forms: Record<string, IntegrationForm[]>;
}

/**
 * Reusable form component for configuring integration settings.
 *
 * Handles integration name, trigger event (form submission), form selection,
 * connection selection, and action selection with react-hook-form validation.
 * The form is pre-selected to "Intake Form" and cannot be changed.
 *
 * @param form - React Hook Form instance for managing form state
 * @param connections - List of available connections to select from
 * @param forms - List of available forms to select from
 * @param providerActions - Map of provider IDs to their available actions
 */
export function IntegrationConfigurationForm({
  form,
  connections,
  forms,
}: IntegrationConfigurationFormProps) {
  // Get selected connection to determine available actions
  const connectionId = form.watch("connectionId");

  const { data: targets, isLoading: isLoadingTargets } = useTargets(connectionId);

  // Reset targetId when connection changes
  const handleConnectionChange = (newConnectionId: string) => {
    form.setValue("connectionId", newConnectionId);
    form.setValue("targetId", ""); // Reset targetId when connection changes
    form.setValue("mappings", []); // Reset mappings when connection changes
    form.trigger("targetId"); // Re-validate target field
  };

  const handleTargetChange = (newTargetId: string) => {
    form.setValue("targetId", newTargetId);
    form.setValue("mappings", []); // Reset mappings when target changes
  };

  return (
    <Form {...form}>
      <form className="p-8 space-y-8">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="block text-sm font-medium text-gray-700 mb-2">
                Integration Name
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-8">
          {/* Step 1: When this happens... */}
          <div className="space-y-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs">
                1
              </span>
              When this happens...
            </h3>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-4">
              <FormField
                control={form.control}
                name="triggerEvent"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                      Trigger Event
                    </FormLabel>
                    <FormControl>
                      <InputGroup data-disabled="true" className="cursor-not-allowed">
                        <InputGroupAddon>
                          <Play size={14} />
                        </InputGroupAddon>
                        <InputGroupInput
                          {...field}
                          value="Form Submission"
                          readOnly
                          disabled
                          className="cursor-not-allowed"
                        />
                      </InputGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="formId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                      Select Form
                    </FormLabel>
                    <FormControl>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none">
                            <SelectValue placeholder="Select a form..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(forms).map(([slug, forms]) => (
                            <SelectGroup key={slug}>
                              <SelectLabel>{slug}</SelectLabel>
                              {forms
                                .sort((a, b) => b.version - a.version)
                                .map((form) => (
                                  <SelectItem
                                    key={form.id}
                                    value={form.id}
                                    className="flex items-center justify-between"
                                  >
                                    {form.name}
                                    {form.state === "published" && (
                                      <span className="bg-primary rounded text-primary-foreground text-xs px-2 py-1 ml-auto">
                                        Published
                                      </span>
                                    )}
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Step 2: Do this... */}
          <div className="space-y-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs">
                2
              </span>
              Do this...
            </h3>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-4">
              <FormField
                control={form.control}
                name="connectionId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                      Use Connection
                    </FormLabel>
                    <Select onValueChange={handleConnectionChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none">
                          <SelectValue placeholder="Select a connection..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {connections.map((connection) => (
                          <SelectItem key={connection.id} value={connection.id}>
                            {connection.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.watch("connectionId") && (
                <FormField
                  control={form.control}
                  name="targetId"
                  disabled={isLoadingTargets || !targets?.length}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                        Target Action
                      </FormLabel>
                      <Select onValueChange={handleTargetChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none">
                            <SelectValue placeholder="Select a target..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {isLoadingTargets ? (
                            <SelectItem disabled value="loading">
                              Loading...
                            </SelectItem>
                          ) : targets?.length ? (
                            targets.map((target) => (
                              <SelectItem key={target.id} value={target.id}>
                                {target.label}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem disabled value="no-targets">
                              No targets available
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </div>
        </div>
      </form>
    </Form>
  );
}

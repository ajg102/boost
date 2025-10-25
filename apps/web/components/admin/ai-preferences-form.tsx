"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { updateAiPreferences } from "app/actions/admin/updateAiPreferences";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "components/ui/form";
import { Input } from "components/ui/input";
import { Separator } from "components/ui/separator";
import { Switch } from "components/ui/switch";
import { Textarea } from "components/ui/textarea";
import { AiPreferences, aiPreferencesSchema } from "models/ai-preferences.zod";
import { isErr } from "models/error/utils";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

interface AiPreferencesFormProps {
  tenantId: string;
  initialPreferences?: AiPreferences;
}

/**
 * Render a form for viewing and editing a tenant's AI preferences.
 *
 * The form is validated against the AiPreferences schema, initializes with default
 * values or the provided `initialPreferences`, and submits updates for the given tenant.
 *
 * @param tenantId - Tenant identifier used when saving updated preferences
 * @param initialPreferences - Optional initial preferences to populate the form
 * @returns The UI form component for editing and saving AI preferences
 */
export function AiPreferencesForm({ tenantId, initialPreferences }: AiPreferencesFormProps) {
  const form = useForm<AiPreferences>({
    resolver: zodResolver(aiPreferencesSchema),
    defaultValues: {
      pii: {
        strip_urls: true,
        strip_emails: true,
        strip_phones: true,
      },
      sse: {
        enabled: true,
      },
      todos: {
        default_due_days: null,
      },
      guardrails: {
        forbidden_program_slugs: [],
      },
      checkpoints: {
        default_target_days: 30,
      },
      model_policy: {
        temperature: 0.15,
        deterministic: true,
      },
      recommendations: {
        max: 5,
        min: 3,
      },
      additional_context: "",
    },
  });

  useEffect(() => {
    if (initialPreferences) {
      form.reset(initialPreferences);
    }
  }, [initialPreferences, form]);

  const onSubmit = async (data: AiPreferences) => {
    const result = await updateAiPreferences({
      tenantId,
      preferences: data,
    });

    if (isErr(result)) {
      toast.error(result.error.message, {
        description: `Request ID: ${result.error.correlationId}`,
        dismissible: true,
      });
    } else {
      toast.success("AI preferences updated successfully");
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* PII Settings */}
        <Card>
          <CardHeader>
            <CardTitle>PII Protection</CardTitle>
            <CardDescription>
              Configure how personally identifiable information is handled
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="pii.strip_emails"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Strip Email Addresses</FormLabel>
                    <FormDescription>
                      Remove email addresses from user input before processing
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="pii.strip_phones"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Strip Phone Numbers</FormLabel>
                    <FormDescription>
                      Remove phone numbers from user input before processing
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="pii.strip_urls"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Strip URLs</FormLabel>
                    <FormDescription>Remove URLs from user input before processing</FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Model Policy */}
        <Card>
          <CardHeader>
            <CardTitle>Model Policy</CardTitle>
            <CardDescription>Configure AI model behavior and parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="model_policy.temperature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Temperature</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="2"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value))}
                      />
                    </FormControl>
                    <FormDescription>
                      Controls randomness (0 = deterministic, 2 = very random)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="model_policy.deterministic"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Deterministic Mode</FormLabel>
                      <FormDescription>
                        Ensure consistent responses for the same input
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
            <CardDescription>Configure how many recommendations to generate</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="recommendations.min"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Minimum Recommendations</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="20"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                      />
                    </FormControl>
                    <FormDescription>Minimum number of recommendations to generate</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="recommendations.max"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Maximum Recommendations</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="20"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                      />
                    </FormControl>
                    <FormDescription>Maximum number of recommendations to generate</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* Todos & Checkpoints */}
        <Card>
          <CardHeader>
            <CardTitle>Todos & Checkpoints</CardTitle>
            <CardDescription>Configure default settings for todos and checkpoints</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="todos.default_due_days"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Default Todo Due Days</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value ? parseInt(e.target.value) : null)
                        }
                        placeholder="Leave empty for no default"
                      />
                    </FormControl>
                    <FormDescription>
                      Default number of days until todos are due (null for no default)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="checkpoints.default_target_days"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Default Checkpoint Target Days</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value ? parseInt(e.target.value) : null)
                        }
                        placeholder="Leave empty for no default"
                      />
                    </FormControl>
                    <FormDescription>Default number of days for checkpoint targets</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* SSE Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Server-Sent Events</CardTitle>
            <CardDescription>Configure real-time communication settings</CardDescription>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name="sse.enabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Enable SSE</FormLabel>
                    <FormDescription>
                      Enable server-sent events for real-time updates
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Additional Context */}
        <Card>
          <CardHeader>
            <CardTitle>Additional Context</CardTitle>
            <CardDescription>Provide additional context or instructions for the AI</CardDescription>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name="additional_context"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Context Instructions</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="e.g., ONLY RETURN RESPONSES IN SPANISH"
                      className="min-h-[100px]"
                    />
                  </FormControl>
                  <FormDescription>
                    Additional instructions or context for AI responses
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Guardrails */}
        <Card>
          <CardHeader>
            <CardTitle>Guardrails</CardTitle>
            <CardDescription>Configure program restrictions and safety measures</CardDescription>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name="guardrails.forbidden_program_slugs"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Forbidden Program Slugs</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value.join(", ")}
                      onChange={(e) => {
                        const slugs = e.target.value
                          .split(",")
                          .map((slug) => slug.trim())
                          .filter((slug) => slug.length > 0);
                        field.onChange(slugs);
                      }}
                      placeholder="program1, program2, program3"
                    />
                  </FormControl>
                  <FormDescription>
                    Comma-separated list of program slugs that should not be recommended
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Separator />

        <div className="flex justify-end">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

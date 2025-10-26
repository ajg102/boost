"use client";
import { zodResolver } from "@hookform/resolvers/zod";
// import updateProgram from "app/actions/admin/programs/updateProgram";
import { ProgramVersion } from "@boost/types";
import updateProgram from "app/actions/admin/programs/updateProgram";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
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
import { Switch } from "components/ui/switch";
import { Textarea } from "components/ui/textarea";
import { ErrorCode } from "models/error/types";
import { isErr } from "models/error/utils";
import { ProgramSchema, programSchema } from "models/forms/admin-forms.zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import ProgramMetadataFields from "./program-metadata-fields";

/**
 * Render an edit form for a Program and handle submitting program updates.
 *
 * On submit, merges edited metadata with the program's existing metadata, calls the server update action,
 * maps any server-side validation errors back onto the form fields, and shows success or error toasts.
 *
 * @param program - Program used to populate the form's default values (including parsed metadata)
 * @returns A React element containing the edit form UI
 */
export default function EditProgramForm({ program }: { program: ProgramVersion }) {
  const form = useForm<ProgramSchema>({
    resolver: zodResolver(programSchema),
    defaultValues: {
      id: program.program_id,
      tenant_id: program.tenant_id,
      name: program.name ?? "",
      summary: program.summary ?? "",
      agent_config_json: program.agent_config_json,
      is_active: ((program.agent_config_json ?? {}) as any).available_to_agent ?? false,

      // New metadata fields
      cost: program.cost ?? "",
      tags: program.tags ?? [],
      duration: program.duration ?? "",
      location: program.location ?? "",
      deadlines: program.deadlines ?? [],
      eligibility: program.eligibility ?? "",
      program_url: program.program_url ?? "",
      application_url: program.application_url ?? "",
    },
  });

  const onSubmit = async (data: ProgramSchema) => {
    const result = await updateProgram({
      ...data,
      agent_config_json:
        typeof data.agent_config_json === "string"
          ? data.agent_config_json
          : JSON.stringify(data.agent_config_json),
    });
    if (isErr(result)) {
      if (result.error.code === ErrorCode.VALIDATION && result.error.fieldErrors) {
        Object.entries(result.error.fieldErrors).forEach(([field, message]) => {
          form.setError(field as keyof ProgramSchema, {
            type: "manual",
            message: message as string,
          });
        });
      }
      toast.error(result.error.message, {
        description: `Request ID: ${result.error.correlationId}`,
        dismissible: true,
      });
      return;
    }

    toast.success(`Successfully updated ${result.data?.name}`);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Edit Program</CardTitle>
          <Button type="submit" form="edit-program-form">
            Save Program
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form id="edit-program-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Program Name</FormLabel>
                  <FormDescription>
                    The name of the program. This is used to identify the program in the system.
                  </FormDescription>
                  <FormControl>
                    <Input {...field} placeholder="Enter the official name of the program" />
                  </FormControl>

                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="summary"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Program Summary</FormLabel>
                  <FormDescription>
                    The summary of the program. This is used to describe the program in the system.
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Provide a short summary describing the program's purpose and goals"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Program Availability</FormLabel>
                    <FormDescription>
                      Program availability is used to toggle the program's availability to agents.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>

                  <FormMessage />
                </FormItem>
              )}
            />
            <ProgramMetadataFields form={form} />
            <FormField
              control={form.control}
              name="agent_config_json"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Agent Configuration</FormLabel>
                  <FormDescription>
                    Agent configuration is used to store the program's configuration.{" "}
                    <span className="text-muted-foreground">This is read-only.</span>
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      {...field}
                      value={
                        typeof field.value === "string"
                          ? field.value
                          : JSON.stringify(field.value, null, 2)
                      }
                      disabled
                      placeholder="Agent configuration"
                      className="bg-gray-100"
                      readOnly
                    />
                  </FormControl>

                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

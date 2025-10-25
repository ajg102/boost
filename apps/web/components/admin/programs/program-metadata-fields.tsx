"use client";
import ChipsInput from "components/admin/forms/chips-input";
import { Button } from "components/ui/button";
import { Calendar } from "components/ui/calendar";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "components/ui/form";
import { Input } from "components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "components/ui/popover";
import { Textarea } from "components/ui/textarea";
import { format } from "date-fns";
import { cn } from "lib/utils";
import { CalendarIcon } from "lucide-react";
import { ProgramSchema } from "models/forms/admin-forms.zod";
import { UseFormReturn } from "react-hook-form";

interface ProgramMetadataFieldsProps {
  form: UseFormReturn<ProgramSchema>;
}

/**
 * Renders the "Program Metadata" section of the program form.
 *
 * Displays controlled inputs wired to the provided react-hook-form `form` for program metadata:
 * cost, duration, location, program URL, application URL, eligibility (multiline), tags (chips),
 * and a dynamic list of deadlines with per-item calendar pickers.
 *
 * Deadlines are stored and updated as strings in "YYYY-MM-DD" format; adding appends an empty
 * deadline slot and removing deletes the selected entry. Selecting a date from the calendar
 * updates the corresponding deadlines array entry.
 *
 * @param form - The react-hook-form controller (UseFormReturn<ProgramSchema>) used to bind each field.
 * @returns The Program Metadata form JSX.
 */
export default function ProgramMetadataFields({ form }: ProgramMetadataFieldsProps) {
  return (
    <div className="space-y-6">
      <div className="border-t pt-6">
        <h3 className="text-lg font-medium mb-4">Program Metadata</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="cost"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cost</FormLabel>
                <FormDescription>
                  The cost of the program (e.g., "Free", "$500", "Not stated")
                </FormDescription>
                <FormControl>
                  <Input {...field} placeholder="e.g., Free, $500, Not stated" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Duration</FormLabel>
                <FormDescription>The duration and schedule of the program</FormDescription>
                <FormControl>
                  <Input {...field} placeholder="e.g., Multi-month cohort (Oct 2025–Jan 2026)" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location</FormLabel>
                <FormDescription>Where the program takes place</FormDescription>
                <FormControl>
                  <Input {...field} placeholder="e.g., Hybrid (mix of in-person/virtual)" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="program_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Program URL</FormLabel>
                <FormDescription>
                  The URL where users can learn more about the program
                </FormDescription>
                <FormControl>
                  <Input {...field} placeholder="https://example.com/program" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="application_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Application URL</FormLabel>
                <FormDescription>The URL where users can apply for the program</FormDescription>
                <FormControl>
                  <Input {...field} placeholder="https://example.com/apply" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="eligibility"
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel>Eligibility</FormLabel>
                <FormDescription>Who is eligible to participate in this program</FormDescription>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="e.g., For-profit small businesses; ≥12 months in operation; revenue-generating; attendance commitment"
                    rows={3}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="tags"
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel>Tags</FormLabel>
                <FormDescription>Add tags to categorize this program</FormDescription>
                <FormControl>
                  <ChipsInput
                    values={field.value || []}
                    onChange={field.onChange}
                    placeholder="Add tag and press Enter"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="deadlines"
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel>Deadlines</FormLabel>
                <FormDescription>Important deadlines for this program</FormDescription>
                <FormControl>
                  <div className="space-y-3">
                    {(field.value || []).map((deadline, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className={cn(
                                "flex-1 justify-start text-left font-normal",
                                !deadline && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {deadline
                                ? (() => {
                                    const [year, month, day] = deadline.split("-");
                                    const date = new Date(
                                      parseInt(year),
                                      parseInt(month) - 1,
                                      parseInt(day)
                                    );
                                    return format(date, "PPP");
                                  })()
                                : "Pick a date"}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent align="start">
                            <Calendar
                              mode="single"
                              selected={
                                deadline
                                  ? (() => {
                                      const [year, month, day] = deadline.split("-");
                                      return new Date(
                                        parseInt(year),
                                        parseInt(month) - 1,
                                        parseInt(day)
                                      );
                                    })()
                                  : undefined
                              }
                              onSelect={(date) => {
                                if (date) {
                                  const newDeadlines = [...(field.value || [])];
                                  // Use the date as-is to avoid timezone issues
                                  const year = date.getFullYear();
                                  const month = String(date.getMonth() + 1).padStart(2, "0");
                                  const day = String(date.getDate()).padStart(2, "0");
                                  newDeadlines[index] = `${year}-${month}-${day}`;
                                  field.onChange(newDeadlines);
                                }
                              }}
                            />
                          </PopoverContent>
                        </Popover>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const newDeadlines = (field.value || []).filter((_, i) => i !== index);
                            field.onChange(newDeadlines);
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const newDeadlines = [...(field.value || []), ""];
                        field.onChange(newDeadlines);
                      }}
                      className="w-full"
                    >
                      Add Deadline
                    </Button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  );
}

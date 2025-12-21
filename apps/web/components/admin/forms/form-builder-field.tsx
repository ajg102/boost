"use client";

import { formFieldType } from "@boost/types";
import { Button } from "components/ui/button";
import { Card, CardContent } from "components/ui/card";
import { Checkbox } from "components/ui/checkbox";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "components/ui/tooltip";
import { formatQuestionKeyCanonical, formatQuestionKeyForTyping } from "lib/forms/question-key";
import { ArrowDown, ArrowUp, InfoIcon, Plus, Trash2 } from "lucide-react";
import { FormBuilderSchema } from "models/forms/admin-forms.zod";
import { UseFormReturn } from "react-hook-form";
import ChipsInput from "./chips-input";

const DISABLED_TYPES: string[] = [
  formFieldType.enum.computed,
  formFieldType.enum.hidden,
  formFieldType.enum.page_break,
  formFieldType.enum.captcha,
  formFieldType.enum.repeater,
  formFieldType.enum.table,
  formFieldType.enum.matrix,
  formFieldType.enum.heading,
  formFieldType.enum.description,
  formFieldType.enum.divider,
  formFieldType.enum.html,
  formFieldType.enum.record_reference,
  formFieldType.enum.user_reference,
  formFieldType.enum.geopoint,
  formFieldType.enum.signature,
  formFieldType.enum.file_upload,
  formFieldType.enum.image_upload,
  formFieldType.enum.tags,
  formFieldType.enum.color,
  formFieldType.enum.richtext,
];

interface FormBuilderFieldProps {
  field: FormBuilderSchema["questions"][number];
  index: number;
  form: UseFormReturn<FormBuilderSchema>;
  addFieldAt: (index: number) => void;
  moveFieldUp: (index: number) => void;
  moveFieldDown: (index: number) => void;
  deleteField: (index: number) => void;
  totalFields: number;
}

/**
 * Render and manage a single question editor within the form builder UI.
 *
 * Renders inputs and controls for configuring one question (key, type, label, placeholder,
 * required flag) and conditionally shows sub-fields (options, "Other" toggle, min/max/step,
 * locale) based on the selected question type. Also provides controls to add a new field at
 * this position, move the field up/down, and delete the field.
 *
 * @param field - The question object from the form schema being edited
 * @param index - Index of this question in the form's questions array
 * @param addFieldAt - Insert a new empty question at the given index
 * @param moveFieldUp - Move this question one position earlier in the list
 * @param moveFieldDown - Move this question one position later in the list
 * @param deleteField - Remove this question from the form
 * @param form - React Hook Form methods controlling the parent form state
 * @param totalFields - Total number of questions in the form (used to disable move controls)
 * @returns A React element representing the UI for editing the specified question
 */
function FormBuilderField({
  field,
  index,
  addFieldAt,
  moveFieldUp,
  moveFieldDown,
  deleteField,
  form,
  totalFields,
}: FormBuilderFieldProps) {
  const questionType = form.watch(`questions.${index}.type`);
  return (
    <div className="group">
      {index > 0 && (
        <div className="relative my-2">
          <div className="h-px bg-border" />
          <div className="absolute inset-0 flex justify-center">
            <Button
              size="sm"
              variant="ghost"
              type="button"
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 focus-visible:opacity-100 group-focus-within:opacity-100 -mt-3 bg-background"
              onClick={() => addFieldAt(index)}
            >
              <Plus className="h-4 w-4 mr-1" /> Add here
            </Button>
          </div>
        </div>
      )}

      <Card>
        <CardContent className="pt-6 space-y-6 grid gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name={`questions.${index}.question_key`}
            render={({ field }) => (
              <FormItem className="w-full col-span-full">
                <FormLabel>Question Key</FormLabel>
                <FormControl>
                  <InputGroup>
                    <InputGroupInput
                      {...field}
                      onChange={(e) => field.onChange(formatQuestionKeyForTyping(e.target.value))}
                      onBlur={(e) => field.onChange(formatQuestionKeyCanonical(e.target.value))}
                      className="w-full"
                    />
                    <InputGroupAddon align="inline-end">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <InputGroupButton
                            variant="ghost"
                            type="button"
                            aria-label="Info"
                            size="icon-xs"
                          >
                            <InfoIcon />
                          </InputGroupButton>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>
                            The question key is used to map this question's answers to connected
                            integrations
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </InputGroupAddon>
                  </InputGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name={`questions.${index}.type`}
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Type</FormLabel>
                <FormControl>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(formFieldType.enum)
                        .sort()
                        .map((type) => (
                          <SelectItem
                            key={type}
                            value={type}
                            disabled={DISABLED_TYPES.includes(type)}
                          >
                            {type
                              .split("_")
                              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                              .join(" ")}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name={`questions.${index}.label`}
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Label</FormLabel>
                <FormControl>
                  <Input {...field} className="w-full" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`questions.${index}.placeholder`}
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Placeholder / Help text</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ""} className="w-full" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={`questions.${index}.required`}
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Required</FormLabel>
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {(questionType === formFieldType.enum.select ||
            questionType === formFieldType.enum.multiselect ||
            questionType === formFieldType.enum.checkbox ||
            questionType === formFieldType.enum.radio) && (
            <FormField
              control={form.control}
              name={`questions.${index}.options`}
              render={({ field }) => (
                <FormItem className="col-span-full">
                  <FormLabel>Options</FormLabel>
                  <FormControl>
                    <ChipsInput
                      values={field.value ?? []}
                      onChange={field.onChange}
                      placeholder="Add option and press Enter"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {(questionType === formFieldType.enum.select ||
            questionType === formFieldType.enum.multiselect ||
            questionType === formFieldType.enum.checkbox ||
            questionType === formFieldType.enum.radio) && (
            <FormField
              control={form.control}
              name={`questions.${index}.enable_other`}
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel>Enable "Other" Option</FormLabel>
                  <FormControl>
                    <Checkbox checked={field.value ?? false} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {(questionType === formFieldType.enum.integer ||
            questionType === formFieldType.enum.decimal ||
            questionType === formFieldType.enum.currency ||
            questionType === formFieldType.enum.slider) && (
            <>
              <FormField
                control={form.control}
                name={`questions.${index}.min`}
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel>Minimum</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value === "" ? null : parseFloat(e.target.value))
                        }
                        className="w-full"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`questions.${index}.max`}
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel>Maximum</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value === "" ? null : parseFloat(e.target.value))
                        }
                        className="w-full"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`questions.${index}.step`}
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel>Step</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value === "" ? null : parseFloat(e.target.value))
                        }
                        className="w-full"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}

          {questionType === formFieldType.enum.currency && (
            <FormField
              control={form.control}
              name={`questions.${index}.locale`}
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel>Locale</FormLabel>
                  <FormControl>
                    <Select value={field.value ?? "en-US"} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select locale" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en-US">en-US</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <div className="flex items-center justify-end col-span-full space-x-2">
            <Button
              size="sm"
              type="button"
              variant="outline"
              disabled={index === 0}
              onClick={() => moveFieldUp(index)}
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              type="button"
              variant="outline"
              disabled={index === totalFields - 1}
              onClick={() => moveFieldDown(index)}
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              type="button"
              variant="destructive"
              onClick={() => deleteField(index)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default FormBuilderField;
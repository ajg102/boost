"use client";

import type { FormField as DbFormField } from "@boost/types";
import { Checkbox } from "components/ui/checkbox";
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  FormField as ShadcnFormField,
} from "components/ui/form";
import { Input } from "components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Textarea } from "components/ui/textarea";

import { useFormContext } from "react-hook-form";

interface FormFieldProps {
  field: DbFormField;
}

/**
 * Normalized shape for select field values.
 * Always use this shape to avoid type inconsistencies.
 */
type SelectFieldValue = {
  value: string;
  other?: string;
};

/**
 * Normalizes a select field value to the standard shape.
 * Handles legacy formats: string, { other: string }, and the new { value: string, other?: string }
 */
function normalizeSelectValue(value: unknown): SelectFieldValue {
  // Handle null/undefined
  if (value === null || value === undefined) {
    return { value: "" };
  }

  // Handle string (legacy format for normal selections)
  if (typeof value === "string") {
    return { value };
  }

  // Handle object
  if (typeof value === "object" && value !== null) {
    // Legacy format: { other: string }
    if ("other" in value && !("value" in value)) {
      return {
        value: "",
        other:
          typeof (value as { other: unknown }).other === "string"
            ? (value as { other: string }).other
            : undefined,
      };
    }

    // Normalized format: { value: string, other?: string }
    if ("value" in value) {
      return {
        value:
          typeof (value as { value: unknown }).value === "string"
            ? (value as { value: string }).value
            : "",
        other:
          "other" in value && typeof (value as { other: unknown }).other === "string"
            ? (value as { other: string }).other
            : undefined,
      };
    }
  }

  // Fallback to empty value
  return { value: "" };
}

/**
 * Renders a form field bound to react-hook-form and displayed with shadcn UI primitives.
 *
 * Binds the field to form state using `field.question_key` as the form name and applies validation:
 * if `field.required` is true a required message of the form "`{label} is required`" is used; for type `"multiselect"` an additional validator requires at least one selected option and returns the same message when empty.
 *
 * @param field - Descriptor for the field. Expected properties: `question_key` (used as the form field name), `label`, `id`, `type` (one of `FormFieldTypeValues`), `options` (for select/multiselect/checkbox), `placeholder`, and `required`.
 * @returns A JSX element for the field wired to form state, validation, and the corresponding shadcn UI control.
 */
export function FormField({ field }: FormFieldProps) {
  const form = useFormContext();

  // Use question_key as the field name
  const fieldName = field.question_key;
  return (
    <ShadcnFormField
      control={form.control}
      name={fieldName}
      rules={{
        required: field.required ? `${field.label} is required` : false,
        validate: (value: unknown) => {
          if (!field.required) return true;
          if (field.type === "multiselect" || field.type === "checkbox") {
            return (Array.isArray(value) && value.length > 0) || `${field.label} is required`;
          }
          if (field.type === "boolean") {
            return value === true || `${field.label} is required`;
          }
          if (field.type === "select") {
            const normalized = normalizeSelectValue(value);
            // Check if value is empty
            if (!normalized.value || normalized.value.trim() === "") {
              return `${field.label} is required`;
            }
            // If "Other" option is selected, check that other text is provided
            if (normalized.other !== undefined) {
              const otherText = normalized.other.trim();
              return otherText.length > 0 || `${field.label} is required`;
            }
            return true;
          }
          return true;
        },
      }}
      render={({ field: formField }) => (
        <FormItem>
          <FormLabel className="text-base font-medium sr-only">
            {field.label}
            {field.required && <span className="text-destructive ml-1">*</span>}
          </FormLabel>
          <FormControl>{renderFieldByType(field, formField)}</FormControl>
          {/* {field.placeholder && field.type !== FormFieldTypeValues.BOOLEAN && (
            <FormDescription>{field.placeholder}</FormDescription>
          )} */}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Renders the form control JSX for a field descriptor and binds it to react-hook-form handlers.
 *
 * @param field - Descriptor for the form field (id, type, placeholder, options, required, etc.) that determines which control to render.
 * @param formField - react-hook-form render-prop bindings for this field (e.g., `value`, `onChange`, etc.) used to bind control state and events.
 * @returns The JSX element for the specified control, or `null` if the field type is unrecognized.
 */
function renderFieldByType(field: DbFormField, formField: any) {
  switch (field.type) {
    case "text":
      return <Input placeholder={field.placeholder} {...formField} />;

    case "textarea":
      return <Textarea placeholder={field.placeholder} className="min-h-[100px]" {...formField} />;

    case "select": {
      // Guard: ensure options is an array before proceeding
      if (!Array.isArray(field.options)) {
        return null;
      }

      // Find the "Other" option using explicit, deterministic matching
      const otherOptionValue = field.options.find((option) => {
        // Exact match to canonical string
        if (option === "Other (please specify)") {
          return true;
        }
        // Prefix-based matching for clear naming convention
        if (typeof option === "string" && option.startsWith("__OTHER__")) {
          return true;
        }
        return false;
      });

      // Normalize the current value to always use { value: string, other?: string }
      const normalized = normalizeSelectValue(formField.value);

      // Determine if "Other" option is selected
      const isOtherSelected = normalized.value === otherOptionValue;

      return (
        <div className="space-y-3">
          <Select
            value={normalized.value}
            onValueChange={(selectedValue) => {
              if (selectedValue === otherOptionValue) {
                // When "Other" is selected, initialize with empty other text
                formField.onChange({ value: selectedValue, other: "" });
              } else {
                // When a regular option is selected, store only value
                formField.onChange({ value: selectedValue });
              }
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder={field.placeholder} />
            </SelectTrigger>
            <SelectContent>
              {field.options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {otherOptionValue && isOtherSelected && (
            <Input
              placeholder="Please specify"
              value={normalized.other || ""}
              onChange={(e) => {
                // Update the normalized shape with new other text
                formField.onChange({ value: normalized.value, other: e.target.value });
              }}
            />
          )}
        </div>
      );
    }

    case "multiselect":
    case "checkbox":
      return (
        <div className="space-y-3">
          {field.options?.map((option) => (
            <div key={option} className="flex items-center space-x-2">
              <Checkbox
                id={`${field.id}-${option}`}
                checked={Array.isArray(formField.value) && formField.value.includes(option)}
                onCheckedChange={(checked) => {
                  const currentValues = Array.isArray(formField.value) ? formField.value : [];
                  // handle indeterminate state
                  if (checked === true) {
                    formField.onChange([...currentValues, option]);
                  } else {
                    formField.onChange(currentValues.filter((v: string) => v !== option));
                  }
                }}
              />
              <label
                htmlFor={`${field.id}-${option}`}
                className="text-sm font-normal cursor-pointer"
              >
                {option}
              </label>
            </div>
          ))}
        </div>
      );

    case "integer":
      return (
        <Input
          type="number"
          placeholder={field.placeholder}
          {...formField}
          onChange={(e) =>
            formField.onChange(e.target.value === "" ? undefined : Number(e.target.value))
          }
        />
      );

    case "boolean":
      return (
        <div className="flex items-center space-x-2">
          <Checkbox
            id={field.id}
            checked={Boolean(formField.value)}
            onCheckedChange={(checked) => formField.onChange(checked)}
          />
          <label htmlFor={field.id} className="text-sm font-normal cursor-pointer">
            Yes
          </label>
        </div>
      );

    default:
      return null;
  }
}

"use client";

import { Badge } from "components/ui/badge";
import { Input } from "components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Textarea } from "components/ui/textarea";
import { FormFieldSchema } from "models/forms/admin-forms.zod";

interface PreviewFieldRendererProps {
  field: FormFieldSchema;
}

/**
 * Renders a read-only preview of a form field matching the pattern from dynamic-form-field.tsx.
 * Supports the same field types but in a non-interactive preview mode.
 *
 * @param field - The form field to render in preview mode
 * @returns A JSX element for the field preview
 */
export function PreviewFieldRenderer({ field }: PreviewFieldRendererProps) {
  switch (field.type) {
    case "text":
    case "email":
    case "url":
      return (
        <Input type={field.type} placeholder={field.placeholder || undefined} disabled readOnly />
      );

    case "textarea":
      return (
        <Textarea
          placeholder={field.placeholder || undefined}
          className="min-h-[100px]"
          disabled
          readOnly
        />
      );

    case "select":
      return (
        <Select disabled>
          <SelectTrigger>
            <SelectValue placeholder={field.placeholder || undefined} />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );

    case "multiselect":
    case "checkbox":
      return (
        <div className="flex flex-wrap gap-2">
          {field.options?.map((option) => (
            <Badge key={option} variant="secondary">
              {option}
            </Badge>
          ))}
        </div>
      );

    case "radio":
      return (
        <div className="space-y-3">
          {field.options?.map((option) => (
            <div key={option} className="flex items-center gap-2">
              <input type="radio" disabled className="cursor-not-allowed" />
              <label className="text-sm cursor-not-allowed">{option}</label>
            </div>
          ))}
        </div>
      );

    case "integer":
    case "decimal":
      return <Input type="number" placeholder={field.placeholder || undefined} disabled readOnly />;

    case "boolean":
      return (
        <div className="flex items-center gap-2">
          <input type="checkbox" disabled className="cursor-not-allowed" />
          <span className="text-sm text-muted-foreground">Yes</span>
        </div>
      );

    case "currency":
      return (
        <Input
          type="number"
          step="0.01"
          min="0"
          placeholder={field.placeholder || "0.00"}
          disabled
          readOnly
        />
      );

    case "date":
      return <Input type="date" placeholder={field.placeholder || undefined} disabled readOnly />;

    case "time":
      return <Input type="time" placeholder={field.placeholder || undefined} disabled readOnly />;

    case "datetime":
      return (
        <Input
          type="datetime-local"
          placeholder={field.placeholder || undefined}
          disabled
          readOnly
        />
      );

    default:
      return <Input type="text" placeholder={field.placeholder || undefined} disabled readOnly />;
  }
}

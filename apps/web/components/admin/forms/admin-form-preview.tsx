"use client";

import { Label } from "components/ui/label";
import { FormFieldSchema } from "models/forms/admin-forms.zod";
import { PreviewFieldRenderer } from "./preview-field-renderer";

interface FormPreviewProps {
  title: string;
  description: string;
  questions: FormFieldSchema[];
}

/**
 * Render a read-only preview of a form using the provided title, description, and questions.
 *
 * @param title - The form title rendered as a heading
 * @param description - The form description rendered as muted/secondary text
 * @param questions - An array of form fields to render; each item's `id` is used as the React key when present, otherwise the index is used. Field rendering matches the pattern from dynamic-form-field.tsx via PreviewFieldRenderer.
 * @returns A React element containing the composed form preview
 */
export default function FormPreview({ title, description, questions }: FormPreviewProps) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="space-y-4">
        {questions.map((field, idx) => (
          <div key={field && field.id ? field.id : idx} className="space-y-2">
            <Label>
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            <PreviewFieldRenderer field={field} />
          </div>
        ))}
      </div>
    </div>
  );
}

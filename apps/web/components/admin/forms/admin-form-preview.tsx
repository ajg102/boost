"use client";

import { FormFieldWithKey } from "components/admin/forms/utils";
import { Badge } from "components/ui/badge";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Textarea } from "components/ui/textarea";

interface FormPreviewProps {
  title: string;
  description: string;
  questions: FormFieldWithKey[];
}

/**
 * Render a read-only preview of a form using the provided title, description, and questions.
 *
 * @param title - The form title rendered as a heading
 * @param description - The form description rendered as muted/secondary text
 * @param questions - An array of form fields to render; each item's `id` is used as the React key when present, otherwise the index is used. Supported field types: `textarea`, `select` (renders options), `checkbox` and `multiselect` (render options as badges), and other types rendered as a text input placeholder.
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
            {field.type === "textarea" ? (
              <Textarea placeholder={field.placeholder || ""} />
            ) : field.type === "select" ? (
              <Select>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={field.placeholder || "Select an option"} />
                </SelectTrigger>
                <SelectContent>
                  {((field.options || []) as string[]).map((option: string) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : field.type === "checkbox" || field.type === "multiselect" ? (
              <div className="flex flex-wrap gap-2">
                {((field.options || []) as string[]).map((option: string) => (
                  <Badge key={option} variant="secondary">
                    {option}
                  </Badge>
                ))}
              </div>
            ) : (
              // ) : field.type === "number" ? (
              //   <Input type="number" placeholder={field.placeholder || ""} />
              // ) : field.type === "boolean" ? (
              //   <div className="flex items-center gap-2">
              //     <input type="checkbox" />
              //     <span className="text-sm text-muted-foreground">Yes</span>
              //   </div>
              <Input type="text" placeholder={field.placeholder || ""} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

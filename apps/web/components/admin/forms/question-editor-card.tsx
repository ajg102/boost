"use client";

import { FormFieldType, formFieldType } from "@boost/types";
import ChipsInput from "components/admin/forms/chips-input";
import { Button } from "components/ui/button";
import { Card, CardContent } from "components/ui/card";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Trash2 } from "lucide-react";

interface QuestionEditorCardProps {
  type: FormFieldType;
  label: string;
  placeholder: string | null;
  required: boolean;
  options: string[] | null;
  onChange: (
    updates: Partial<{
      type: FormFieldType;
      label: string;
      placeholder: string | null;
      required: boolean;
      options: string[] | null;
    }>
  ) => void;
  onDelete: () => void;
}

/**
 * Renders a card UI for editing a single question's properties.
 *
 * The component displays controls to edit the question type, label, placeholder/help text,
 * and required flag. When the type is "select" or "checkbox" an Options chips input is shown.
 *
 * @param type - The current question input type (e.g., FormFieldTypeValues)
 * @param label - The visible label shown for the question
 * @param placeholder - Optional placeholder or help text for the question; empty string is displayed when null
 * @param required - Whether the question is required
 * @param options - An array of option strings for select/checkbox types, or `null` when no options are set
 * @param onChange - Callback invoked with partial updates to the question properties (type, label, placeholder, required, options)
 * @param onDelete - Callback invoked when the delete action is triggered
 * @returns A JSX element representing the question editor card
 */
export default function QuestionEditorCard({
  type,
  label,
  placeholder,
  required,
  options,
  onChange,
  onDelete,
}: QuestionEditorCardProps) {
  return (
    <Card>
      <CardContent className="pt-6 space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="w-full space-y-2">
            <Label>Type</Label>
            <Select
              value={type}
              onValueChange={(value) => onChange({ type: value as FormFieldType })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={formFieldType.enum.text}>Text</SelectItem>
                <SelectItem value={formFieldType.enum.textarea}>Textarea</SelectItem>
                <SelectItem value={formFieldType.enum.select}>Select</SelectItem>
                <SelectItem value={formFieldType.enum.checkbox}>Multi-select</SelectItem>
                <SelectItem value={formFieldType.enum.integer}>Number</SelectItem>
                <SelectItem value={formFieldType.enum.boolean}>Boolean</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-full space-y-2">
            <Label>Label</Label>
            <Input
              value={label}
              onChange={(e) => onChange({ label: e.target.value })}
              className="w-full"
            />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="w-full space-y-2">
            <Label>Placeholder / Help text</Label>
            <Input
              value={placeholder ?? ""}
              onChange={(e) => onChange({ placeholder: e.target.value })}
              className="w-full"
            />
          </div>
          <div className="w-full space-y-2">
            <Label>Required</Label>
            <div className="h-10 flex items-center">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={!!required}
                onChange={(e) => onChange({ required: e.target.checked })}
              />
            </div>
          </div>
        </div>

        {(type === formFieldType.enum.select || type === formFieldType.enum.checkbox) && (
          <div className="space-y-2">
            <Label>Options</Label>
            <ChipsInput
              values={(options as string[]) || []}
              onChange={(vals) => onChange({ options: vals.length ? vals : null })}
              placeholder="Add option and press Enter"
            />
          </div>
        )}

        <div className="flex items-center justify-end">
          <Button size="sm" variant="destructive" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import { Button } from "components/ui/button";
import { CardDescription, CardTitle } from "components/ui/card";
import { Edit, Eye, Save, Upload } from "lucide-react";

interface FormBuilderHeaderProps {
  title: string;
  slug: string;
  version: number;
  state: string;
  isEditing: boolean;
  isSubmitting: boolean;
  onEdit: () => void;
  onPublish: () => Promise<void>;
}

/**
 * Render the form builder header with title, metadata, and action buttons.
 *
 * Displays the provided title and a description line combining `slug`, `version` (prefixed with `v`), and `state`, and renders three action buttons: Edit/Preview, Save, and Publish.
 *
 * @param title - The form title to display
 * @param slug - The form slug shown in the description line
 * @param version - The form version shown in the description line (prefixed with `v`)
 * @param state - The current form state; when equal to `"published"` the Publish button is disabled
 * @param onEdit - Callback invoked when the Edit/Preview button is clicked
 * @param onPublish - Async callback invoked when the Publish button is clicked
 * @param isEditing - When true, the Edit button shows as "Preview" with an Eye icon; otherwise shows "Edit" with an Edit icon
 * @param isSubmitting - When true, Save and Publish buttons are disabled to indicate an ongoing submit/save action
 * @returns The header element containing title, metadata, and the Edit/Preview, Save, and Publish buttons
 */
function FormBuilderHeader({
  title,
  slug,
  version,
  state,
  onEdit,
  onPublish,
  isEditing,
  isSubmitting,
}: FormBuilderHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {slug} • v{version} • {state}
        </CardDescription>
      </div>
      <div className="flex gap-2">
        <Button size="sm" type="button" variant="outline" onClick={onEdit}>
          {isEditing ? <Eye className="h-4 w-4" /> : <Edit className="h-4 w-4" />}
          {isEditing ? "Preview" : "Edit"}
        </Button>
        <Button size="sm" type="submit" form="form-builder-form" disabled={isSubmitting}>
          <Save className="h-4 w-4 mr-1" /> Save
        </Button>
        <Button
          size="sm"
          type="button"
          variant="outline"
          onClick={onPublish}
          disabled={state === "published" || isSubmitting}
        >
          <Upload className="h-4 w-4 mr-1" /> Publish
        </Button>
      </div>
    </div>
  );
}

export default FormBuilderHeader;
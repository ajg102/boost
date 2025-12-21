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

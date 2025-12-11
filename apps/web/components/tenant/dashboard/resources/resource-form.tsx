"use client";

import type { TenantResource } from "@boost/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { upsertResource } from "app/actions/tenant/resources/upsertResource";
import ChipsInput from "components/admin/forms/chips-input";
import { Button } from "components/ui/button";
import { Checkbox } from "components/ui/checkbox";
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
import { Label } from "components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Textarea } from "components/ui/textarea";
import { File, Link as LinkIcon, Upload, X } from "lucide-react";
import { ErrorCode } from "models/error/types";
import { isErr } from "models/error/utils";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const resourceSchema = z
  .object({
    title: z.string().min(1, "Title is required"),
    description: z.string().nullable().optional(),
    tags: z.array(z.string()).default([]),
    type: z.enum(["template", "video", "article", "course", "tool", "document", "other"]),
    s3_key: z.string().nullable().optional(),
    s3_url: z.string().nullable().optional(),
    file_name: z.string().nullable().optional(),
    mime_type: z.string().nullable().optional(),
    file_size_bytes: z.string().nullable().optional(),
    external_url: z
      .url("Invalid URL")
      .nullable()
      .optional()
      .or(z.literal("").transform(() => null)),
    is_public: z.boolean().default(false),
    is_featured: z.boolean().default(false),
  })
  .refine((data) => data.s3_key || (data.external_url && data.external_url.trim() !== ""), {
    message: "Either a file or external URL must be provided",
    path: ["external_url"],
  });

type ResourceFormData = z.infer<typeof resourceSchema>;

interface ResourceFormProps {
  tenantSlug: string;
  resource?: TenantResource | null;
  onSuccess?: (resource: TenantResource) => void;
  onCancel?: () => void;
}

/**
 * Form component for creating or editing a tenant resource.
 * Handles both file uploads and external URLs.
 */
export function ResourceForm({ tenantSlug, resource, onSuccess, onCancel }: ResourceFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [resourceType, setResourceType] = useState<"file" | "url">(() => {
    // Determine initial type based on existing resource
    if (resource) {
      return resource.s3_key ? "file" : "url";
    }
    return "file";
  });

  const form = useForm({
    resolver: zodResolver(resourceSchema),
    defaultValues: {
      title: resource?.title || "",
      description: resource?.description || "",
      tags: resource?.tags || [],
      type: resource?.type || undefined,
      s3_key: resource?.s3_key || null,
      s3_url: resource?.s3_url || null,
      file_name: resource?.file_name || null,
      mime_type: resource?.mime_type || null,
      file_size_bytes: resource?.file_size_bytes || null,
      external_url: resource?.external_url || null,
      is_public: resource?.is_public || false,
      is_featured: resource?.is_featured || false,
    },
    shouldUnregister: false, // Keep field values when fields are unmounted
  });

  const uploadFile = useCallback(
    async (file: File) => {
      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch(`/api/tenant/${tenantSlug}/resources/upload`, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: "Upload failed" }));
          throw new Error(errorData.error || "Upload failed");
        }

        const result = await response.json();
        if (!result.success) {
          throw new Error(result.error || "Upload failed");
        }

        // Update form fields with uploaded file data
        form.setValue("s3_key", result.s3Key);
        form.setValue("s3_url", result.s3Url);
        form.setValue("file_name", result.name);
        form.setValue("mime_type", result.mime);
        form.setValue("file_size_bytes", result.size.toString());
        setResourceType("file");

        toast.success("File uploaded successfully");
      } catch (error) {
        toast.error(
          `Failed to upload file: ${error instanceof Error ? error.message : "Unknown error"}`
        );
      } finally {
        setIsUploading(false);
      }
    },
    [tenantSlug, form]
  );

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        await uploadFile(acceptedFiles[0]);
      }
    },
    [uploadFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: isUploading || isSubmitting,
    maxSize: 50 * 1024 * 1024, // 50MB
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-powerpoint": [".ppt"],
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
      "text/plain": [".txt"],
      "text/csv": [".csv"],
      "video/mp4": [".mp4"],
      "video/mpeg": [".mpeg"],
      "video/quicktime": [".mov"],
    },
    maxFiles: 1,
  });

  const formatFileSize = (bytes: string | number | null | undefined) => {
    if (!bytes) return "";
    const numBytes = typeof bytes === "string" ? parseInt(bytes) : bytes;
    if (numBytes < 1024) return `${numBytes} B`;
    if (numBytes < 1024 * 1024) return `${(numBytes / 1024).toFixed(1)} KB`;
    return `${(numBytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const removeFile = () => {
    form.setValue("s3_key", null);
    form.setValue("s3_url", null);
    form.setValue("file_name", null);
    form.setValue("mime_type", null);
    form.setValue("file_size_bytes", null);
  };

  const onSubmit = async (data: ResourceFormData) => {
    setIsSubmitting(true);

    try {
      // Submit based on selected resource type
      const submitData = {
        tenantSlug,
        id: resource?.id,
        title: data.title,
        description: data.description || null,
        tags: data.tags || [],
        type: data.type,
        is_public: data.is_public,
        is_featured: data.is_featured,
        is_archived: resource?.is_archived ?? false,
        // Only include file data if file type is selected
        ...(resourceType === "file"
          ? {
              s3_key: data.s3_key,
              s3_url: data.s3_url,
              file_name: data.file_name,
              mime_type: data.mime_type,
              file_size_bytes: data.file_size_bytes,
              external_url: null,
            }
          : {
              s3_key: null,
              s3_url: null,
              file_name: null,
              mime_type: null,
              file_size_bytes: null,
              external_url: data.external_url || null,
            }),
      };

      const result = await upsertResource(submitData);

      if (isErr(result)) {
        if (result.error.code === ErrorCode.VALIDATION && result.error.fieldErrors) {
          Object.entries(result.error.fieldErrors).forEach(([field, message]) => {
            form.setError(field as keyof ResourceFormData, {
              type: "manual",
              message: message as string,
            });
          });
        }
        toast.error(result.error.message || "Failed to save resource");
        return;
      }

      toast.success(resource ? "Resource updated successfully" : "Resource created successfully");
      onSuccess?.(result.data.resource);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Watch file-related fields for display
  const fileName = form.watch("file_name");
  const fileSizeBytes = form.watch("file_size_bytes");

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title *</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea {...field} value={field.value || ""} rows={3} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type *</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="template">Template</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="article">Article</SelectItem>
                  <SelectItem value="course">Course</SelectItem>
                  <SelectItem value="tool">Tool</SelectItem>
                  <SelectItem value="document">Document</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tags</FormLabel>
              <FormControl>
                <ChipsInput
                  values={field.value || []}
                  onChange={(vals) => field.onChange(vals)}
                  placeholder="Add tag and press Enter"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Resource Source</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={resourceType === "file" ? "default" : "outline"}
                onClick={() => {
                  setResourceType("file");
                }}
                className="flex-1"
              >
                <Upload className="h-4 w-4 mr-2" />
                File Upload
              </Button>
              <Button
                type="button"
                variant={resourceType === "url" ? "default" : "outline"}
                onClick={() => {
                  setResourceType("url");
                }}
                className="flex-1"
              >
                <LinkIcon className="h-4 w-4 mr-2" />
                External URL
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Choose whether to upload a file or provide an external link
            </p>
          </div>

          <div className={resourceType === "file" ? "" : "hidden"}>
            <FormField
              control={form.control}
              name="s3_key"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>File Upload</FormLabel>
                  <FormControl>
                    {field.value ? (
                      <div className="flex items-center gap-3 rounded-lg border bg-background p-4">
                        <File className="h-5 w-5 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{fileName || "Uploaded file"}</p>
                          {fileSizeBytes && (
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(fileSizeBytes)}
                            </p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={removeFile}
                          disabled={isSubmitting}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div
                        {...getRootProps()}
                        className={`cursor-pointer rounded-lg border-2 border-dashed p-6 transition-colors ${
                          isDragActive
                            ? "border-primary bg-primary/5"
                            : "border-muted-foreground/25 hover:border-muted-foreground/50"
                        } ${isUploading || isSubmitting ? "opacity-50 cursor-not-allowed" : ""}`}
                      >
                        <input {...getInputProps()} />
                        <div className="flex flex-col items-center justify-center gap-2 text-center">
                          <Upload className="h-8 w-8 text-muted-foreground" />
                          <div className="text-sm">
                            <span className="font-medium text-primary">Click to upload</span> or
                            drag and drop
                          </div>
                          <p className="text-xs text-muted-foreground">
                            PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, Images, Videos (max 50MB)
                          </p>
                          {isUploading && (
                            <p className="text-xs text-muted-foreground">Uploading...</p>
                          )}
                        </div>
                      </div>
                    )}
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className={resourceType === "url" ? "" : "hidden"}>
            <FormField
              control={form.control}
              name="external_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>External URL</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value || ""}
                      type="url"
                      placeholder="https://example.com/resource"
                    />
                  </FormControl>
                  <FormDescription>Provide an external link to the resource</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="flex gap-4">
          <FormField
            control={form.control}
            name="is_public"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Public</FormLabel>
                  <FormDescription>Make this resource publicly accessible</FormDescription>
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="is_featured"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Featured</FormLabel>
                  <FormDescription>Feature this resource prominently</FormDescription>
                </div>
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : resource ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

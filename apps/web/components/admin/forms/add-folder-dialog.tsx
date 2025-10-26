"use client";

import { createForm } from "app/actions/admin/forms/saveForm";
import { Button } from "components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "components/ui/dialog";
import { Input } from "components/ui/input";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { useDebouncedCallback } from "hooks/use-debounced-callback";
import { FolderPlus } from "lucide-react";
import { isErr } from "models/error/utils";
import { redirect } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import slugify from "slugify";
import { toast } from "sonner";
import { slugToTitle } from "./utils";

interface FormData {
  slug: string;
  title: string;
}

interface AddFolderDialogProps {
  tenantId: string;
}

/**
 * Renders a dialog allowing an admin to create a new form folder by entering a title; the slug is auto-generated from the title and an initial draft form is created on submit.
 *
 * @param tenantId - Tenant identifier used when creating the form and constructing the redirect URL
 * @returns The dialog JSX element for adding a new form folder
 */
export default function AddFolderDialog({ tenantId }: AddFolderDialogProps) {
  const [open, setOpen] = useState(false);

  const form = useForm<FormData>({
    defaultValues: {
      slug: "",
      title: "",
    },
  });

  const {
    handleSubmit,
    watch,
    setValue,
    reset,
    control,
    formState: { isSubmitting },
  } = form;

  const titleValue = watch("title");

  // Debounced function to update slug from title
  const debouncedUpdateSlug = useDebouncedCallback((title: string) => {
    if (title.trim()) {
      const slugifiedTitle = slugify(title, { lower: true, strict: true });
      setValue("slug", slugifiedTitle);
    }
  }, 300);

  const onSubmit = async (data: FormData) => {
    const finalTitle = data.title.trim() || slugToTitle(data.slug);
    const finalSlug = data.slug.trim();

    const saved = await createForm({
      tenantId,
      slug: finalSlug,
      title: finalTitle,
      description: "",
    });
    if (isErr(saved)) {
      toast.error(saved.error.message, {
        description: `Request ID: ${saved.error.correlationId}`,
        dismissible: true,
      });
      return;
    }
    toast.success("Created folder and initial draft form");

    // Reset form and close dialog immediately
    reset();
    setOpen(false);

    redirect(`/admin/${tenantId}/forms/${saved.data.slug}`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <FolderPlus className="h-4 w-4 mr-1" /> Create Form
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create New Form Folder</DialogTitle>
          <DialogDescription>
            Create a new form with a title. The slug will be automatically generated from the title.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={control}
              name="title"
              rules={{ required: "Title is required" }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value);
                        debouncedUpdateSlug(value);
                      }}
                      placeholder="Enter form title"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="slug"
              rules={{ required: "Slug is required" }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      disabled
                      placeholder="Auto-generated from title"
                      className="bg-muted"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !titleValue?.trim()}>
                {isSubmitting ? "Creating..." : "Create Folder"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
"use client";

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

import { createProgram } from "app/actions/admin/programs/createProgram";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { useDebouncedCallback } from "hooks/use-debounced-callback";
import { FolderPlus } from "lucide-react";
import { isErr } from "models/error/utils";
import { redirect } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import slugify from "slugify";
import { toast } from "sonner";

interface FormData {
  slug: string;
  name: string;
}

interface AddProgramDialogProps {
  tenantId: string;
}

/**
 * UI component that renders a dialog for creating a new program for a given tenant.
 *
 * The form auto-generates a URL-friendly slug from the program name (debounced). Submitting the
 * form creates the program for `tenantId`; on success the form resets, the dialog closes, a
 * success toast is shown, and the browser redirects to the new program's admin page. On error a
 * toast with the error message and correlation ID is shown.
 *
 * @param tenantId - Tenant identifier used when creating the program and composing the redirect path
 * @returns The dialog element that contains the program creation form
 */
export default function AddProgramDialog({ tenantId }: AddProgramDialogProps) {
  const [open, setOpen] = useState(false);

  const form = useForm<FormData>({
    defaultValues: {
      slug: "",
      name: "",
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

  const nameValue = watch("name");

  // Debounced function to update slug from title
  const debouncedUpdateSlug = useDebouncedCallback((name: string) => {
    if (name.trim()) {
      const slugifiedTitle = slugify(name, { lower: true, strict: true });
      setValue("slug", slugifiedTitle);
    }
  }, 300);

  const onSubmit = async (data: FormData) => {
    const finalName = data.name.trim();
    const finalSlug = data.slug.trim();
    const saved = await createProgram({
      tenantId,
      slug: finalSlug,
      name: finalName,
    });
    if (isErr(saved)) {
      toast.error(saved.error.message, {
        description: `Request ID: ${saved.error.correlationId}`,
        dismissible: true,
      });
      return;
    }
    toast.success("Created program");

    // Reset form and close dialog immediately
    reset();
    setOpen(false);

    redirect(`/admin/${tenantId}/programs/${saved.data.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <FolderPlus className="h-4 w-4 mr-1" /> New Program
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create New Program</DialogTitle>
          <DialogDescription>
            Create a new program with a name. The slug will be automatically generated from the
            name.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={control}
              name="name"
              rules={{ required: "Name is required" }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value);
                        debouncedUpdateSlug(value);
                      }}
                      placeholder="Enter program name"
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
                      placeholder="Auto-generated from name"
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
              <Button type="submit" disabled={isSubmitting || !nameValue?.trim()}>
                {isSubmitting ? "Creating..." : "Create Program"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
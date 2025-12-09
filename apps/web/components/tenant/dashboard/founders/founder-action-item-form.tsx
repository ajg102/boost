"use client";

import type { FounderActionItem } from "@boost/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { createFounderActionItem } from "app/actions/founders/createFounderActionItem";
import { updateFounderActionItem } from "app/actions/founders/updateFounderActionItem";
import { Button } from "components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Textarea } from "components/ui/textarea";
import { ErrorCode } from "models/error/types";
import { isErr } from "models/error/utils";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const actionItemSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().nullable().optional(),
  status: z.string(),
  priority: z.number().min(0).max(2),
  due_at: z.string().nullable().optional(),
  assigned_to_user_id: z.string().nullable().optional(),
});

type ActionItemFormData = z.infer<typeof actionItemSchema>;

interface FounderActionItemFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantSlug: string;
  founderProfileId: string;
  actionItem?: FounderActionItem | null;
  onSuccess?: (actionItem?: FounderActionItem) => void;
}

export function FounderActionItemForm({
  open,
  onOpenChange,
  tenantSlug,
  founderProfileId,
  actionItem,
  onSuccess,
}: FounderActionItemFormProps) {
  const form = useForm<ActionItemFormData>({
    resolver: zodResolver(actionItemSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "pending",
      priority: 0,
      due_at: "",
      assigned_to_user_id: "",
    },
  });

  // Update form values when actionItem changes
  useEffect(() => {
    if (actionItem) {
      form.reset({
        title: actionItem.title || "",
        description: actionItem.description || "",
        status: actionItem.status || "pending",
        priority: actionItem.priority ?? 0,
        due_at: actionItem.due_at ? new Date(actionItem.due_at).toISOString().split("T")[0] : "",
        assigned_to_user_id: actionItem.assigned_to_user_id || "",
      });
    } else {
      form.reset({
        title: "",
        description: "",
        status: "pending",
        priority: 0,
        due_at: "",
        assigned_to_user_id: "",
      });
    }
  }, [actionItem, form]);

  const onSubmit = async (data: ActionItemFormData) => {
    // Parse date string to avoid timezone issues
    // Date input returns YYYY-MM-DD, parse it as local date at midnight
    let dueAt: Date | null = null;
    if (data.due_at) {
      const [year, month, day] = data.due_at.split("-").map(Number);
      dueAt = new Date(year, month - 1, day);
    }

    const actionItemData = {
      ...data,
      due_at: dueAt,
      assigned_to_user_id:
        data.assigned_to_user_id && data.assigned_to_user_id.trim() !== ""
          ? data.assigned_to_user_id
          : null,
    };

    let result;
    if (actionItem) {
      result = await updateFounderActionItem({
        tenantSlug,
        actionItemId: actionItem.id,
        updates: actionItemData,
      });
    } else {
      result = await createFounderActionItem({
        tenantSlug,
        founderProfileId,
        actionItem: actionItemData,
      });
    }

    if (isErr(result)) {
      if (result.error.code === ErrorCode.VALIDATION && result.error.fieldErrors) {
        Object.entries(result.error.fieldErrors).forEach(([field, message]) => {
          form.setError(field as keyof ActionItemFormData, {
            type: "manual",
            message: message as string,
          });
        });
      }
      toast.error(result.error.message || "Failed to save action item");
      return;
    }

    toast.success(
      actionItem ? "Action item updated successfully" : "Action item created successfully"
    );
    form.reset();
    onOpenChange(false);

    // Return the created/updated item for optimistic updates
    if (actionItem && result.data?.actionItem) {
      // For updates, return the updated item from server
      onSuccess?.(result.data.actionItem);
    } else if (!actionItem && result.data?.actionItem) {
      // For creates, return the new item from the server
      onSuccess?.(result.data.actionItem);
    } else {
      onSuccess?.();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{actionItem ? "Edit Action Item" : "Create Action Item"}</DialogTitle>
          <DialogDescription>
            {actionItem
              ? "Update the action item details below."
              : "Create a new action item for this founder."}
          </DialogDescription>
        </DialogHeader>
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

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      value={field.value.toString()}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="0">Normal</SelectItem>
                        <SelectItem value="1">High</SelectItem>
                        <SelectItem value="2">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="due_at"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} type="date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit">{actionItem ? "Update" : "Create"}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

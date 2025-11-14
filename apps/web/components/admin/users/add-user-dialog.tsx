"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { addUser } from "app/actions/admin/users/addUser";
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

const addUserSchema = z.object({
  email: z.email("Please enter a valid email address"),
  name: z.string().optional(),
  role: z.enum(["owner", "editor", "viewer"]),
});

type AddUserFormData = z.infer<typeof addUserSchema>;

interface AddUserDialogProps {
  tenantId: string;
  onUserAdded: (user: {
    userId: string;
    email: string | null;
    name: string | null;
    role: "owner" | "editor" | "viewer";
  }) => void;
}

/**
 * Renders an "Add User" dialog that collects email, optional name, and role, and submits a request to add the user to the specified tenant.
 *
 * The component invokes `onUserAdded` with the new user's `{ userId, email, name, role }` when the add operation succeeds.
 *
 * @param tenantId - The tenant identifier to which the new user will be added.
 * @param onUserAdded - Callback invoked after a successful add with the created user's data.
 * @returns A React element rendering the Add User dialog UI.
 */
export function AddUserDialog({ tenantId, onUserAdded }: AddUserDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const form = useForm<AddUserFormData>({
    resolver: zodResolver(addUserSchema),
    defaultValues: {
      email: "",
      name: "",
      role: "viewer",
    },
  });

  const handleSubmit = async (data: AddUserFormData) => {
    startTransition(async () => {
      const result = await addUser({
        tenantId,
        email: data.email,
        name: data.name || undefined,
        role: data.role,
      });

      if (result.ok) {
        toast.success("User added successfully", {
          description: `${data.email} has been granted ${data.role} access`,
        });
        setOpen(false);
        form.reset();
        router.refresh();
        onUserAdded({
          userId: result.data.id,
          email: result.data.email,
          name: result.data.name,
          role: data.role,
        });
      } else {
        toast.error(result.error.message, {
          description: result.error.correlationId
            ? `Request ID: ${result.error.correlationId}`
            : undefined,
          dismissible: true,
        });
      }
    });
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add User</DialogTitle>
          <DialogDescription>
            Add a new user to this tenant. They will be created in the system if they don't exist.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email *</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="user@example.com"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" disabled={isPending} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="owner">Owner</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="viewer">Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Adding..." : "Add User"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
"use client";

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
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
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
import { toast } from "sonner";

interface AddUserDialogProps {
  tenantId: string;
  onUserAdded: (user: {
    userId: string;
    email: string | null;
    name: string | null;
    role: "owner" | "editor" | "viewer";
  }) => void;
}

export function AddUserDialog({ tenantId, onUserAdded }: AddUserDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formData, setFormData] = useState({
    email: "",
    name: "",
    role: "viewer" as "owner" | "editor" | "viewer",
  });

  const handleSubmit = async () => {
    if (!formData.email) return;

    startTransition(async () => {
      const result = await addUser({
        tenantId,
        email: formData.email,
        name: formData.name || undefined,
        role: formData.role,
      });

      if (result.ok) {
        toast.success("User added successfully", {
          description: `${formData.email} has been granted ${formData.role} access`,
        });
        setOpen(false);
        setFormData({ email: "", name: "", role: "viewer" });
        router.refresh();
        onUserAdded({
          userId: result.data.id,
          email: result.data.email,
          name: result.data.name,
          role: formData.role,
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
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
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="user@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="John Doe"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="role">Role *</Label>
            <Select
              value={formData.role}
              onValueChange={(value: "owner" | "editor" | "viewer") =>
                setFormData({ ...formData, role: value })
              }
            >
              <SelectTrigger id="role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="owner">Owner</SelectItem>
                <SelectItem value="editor">Editor</SelectItem>
                <SelectItem value="viewer">Viewer</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isPending || !formData.email}>
            {isPending ? "Adding..." : "Add User"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

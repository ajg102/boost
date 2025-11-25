"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { getAuthUrl } from "app/actions/integrations/monday/getAuthUrl";
import { getMondayBoards, type MondayBoard } from "app/actions/integrations/monday/getBoards";
import { useDashboardSettings } from "components/tenant/dashboard/dashboard-settings-context";
import { Button } from "components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { VariableName } from "components/workflow-editor/node-common/variable-name";
import { isErr } from "models/error/utils";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: z.infer<typeof formSchema>) => void;
  defaultValues: Partial<z.infer<typeof formSchema>>;
}

const formSchema = z.object({
  boardId: z.string().min(1, "Please select a board"),
  groupId: z.string().min(1, "Please select a group"),
  variableName: z
    .string()
    .regex(/^[a-zA-Z0-9_]+$/, "Variable name must be alphanumeric and underscore"),
});

export type FormType = z.infer<typeof formSchema>;

export const MondayBoardDialog = ({ open, onOpenChange, onSubmit, defaultValues }: Props) => {
  const [boards, setBoards] = useState<MondayBoard[]>([]);
  const [isLoadingBoards, setIsLoadingBoards] = useState(false);
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const { dashboardSettings } = useDashboardSettings();
  const crmSettings = dashboardSettings.settings.crm;
  const configured = Object.keys(crmSettings?.monday?.credentials || {}).length > 0;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      boardId: defaultValues.boardId || "",
      groupId: defaultValues.groupId || "",
      variableName: defaultValues.variableName || "",
    },
  });

  const boardId = form.watch("boardId");

  // Get groups for the selected board from the boards data
  const selectedBoard = boards.find((board) => board.id === boardId);
  const groups = selectedBoard?.groups || [];

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      form.reset({
        boardId: defaultValues.boardId || "",
        groupId: defaultValues.groupId || "",
        variableName: defaultValues.variableName || "",
      });
      // Fetch boards when dialog opens
      if (configured) {
        fetchBoards();
      }
    }
  }, [open, defaultValues, form, configured]);

  // Reset group selection when board changes
  useEffect(() => {
    if (boardId) {
      const currentGroupId = form.getValues("groupId");
      const boardGroups = boards.find((b) => b.id === boardId)?.groups || [];
      // Reset group if current group is not in the new board's groups
      if (currentGroupId && !boardGroups.find((g) => g.id === currentGroupId)) {
        form.setValue("groupId", "");
      }
    } else {
      form.setValue("groupId", "");
    }
  }, [boardId, boards, form]);

  const fetchBoards = async () => {
    if (!tenantSlug) return;
    setIsLoadingBoards(true);
    try {
      const fetchedBoards = await getMondayBoards(tenantSlug);
      setBoards(fetchedBoards);
    } catch (error) {
      console.error("Failed to fetch boards:", error);
    } finally {
      setIsLoadingBoards(false);
    }
  };

  const handleSubmit = (values: z.infer<typeof formSchema>) => {
    onSubmit(values);
    onOpenChange(false);
  };

  const configureMonday = async () => {
    if (!tenantSlug) return;
    const res = await getAuthUrl(tenantSlug);
    if (isErr(res)) {
      toast.error(res.error.message);
      return;
    }
    window.open(res.data, "_blank");
  };

  const watchVariableName = form.watch("variableName") || "my_variable";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Monday Board</DialogTitle>
          <DialogDescription>
            Select a board and group to create items in Monday.com
          </DialogDescription>
        </DialogHeader>
        {!configured ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              Please configure Monday.com to use this workflow.
            </p>
            <Button onClick={configureMonday}>Configure Monday.com</Button>
            <p className="text-xs text-muted-foreground text-center">
              You may need to save your workflow and refresh the page after configuring Monday.com.
            </p>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 mt-4">
              <VariableName form={form} watchVariableName={watchVariableName} />
              <FormField
                control={form.control}
                name="boardId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Board</FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          form.setValue("groupId", ""); // Reset group when board changes
                        }}
                        value={field.value}
                        disabled={isLoadingBoards}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={isLoadingBoards ? "Loading boards..." : "Select a board"}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {boards.map((board) => (
                            <SelectItem key={board.id} value={board.id}>
                              {board.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription>
                      Select the Monday.com board where items will be created
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="groupId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Group</FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={!boardId}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={!boardId ? "Select a board first" : "Select a group"}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {groups.map((group) => (
                            <SelectItem key={group.id} value={group.id}>
                              {group.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription>
                      Select the group within the board where items will be created
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="mt-6">
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </DialogClose>
                <Button type="submit">Done</Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};

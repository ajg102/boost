"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Textarea } from "components/ui/textarea";
import { VariableName } from "components/workflow-editor/node-common/variable-name";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

export type FormType = z.infer<typeof formSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: z.infer<typeof formSchema>) => void;
  defaultValues: Partial<z.infer<typeof formSchema>>;
}

const formSchema = z.object({
  variableName: z
    .string()
    .regex(/^[a-zA-Z0-9_]+$/, "Variable name must be alphanumeric and underscore"),
  data: z.string().optional(),
});

export const ManualTriggerDialog = ({ open, onOpenChange, onSubmit, defaultValues }: Props) => {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) {
      form.reset({
        ...defaultValues,
      });
    }
  }, [defaultValues, open, form]);

  const handleSubmit = (values: z.infer<typeof formSchema>) => {
    onSubmit(values);
    onOpenChange(false);
  };

  const watchVariableName = form.watch("variableName") || "my_variable";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manual Trigger</DialogTitle>
          <DialogDescription>Trigger the workflow manually</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 mt-4">
            <VariableName form={form} watchVariableName={watchVariableName} />
            <FormField
              control={form.control}
              name="data"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Initial Data (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter data to pass as initial data to the workflow (Optional)"
                      className="min-h-[100px] p-2 text-sm font-mono"
                      {...field}
                    />
                  </FormControl>

                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="mt-4">
              <DialogClose className="mr-2 bg-accent p-2 rounded-md">Cancel</DialogClose>
              <Button type="submit" className="bg-primary p-2 rounded-md">
                Done
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

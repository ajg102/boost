"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Textarea } from "components/ui/textarea";
import { cn } from "lib/utils";
import { Bug, CheckCircle, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";

const bugReportSchema = z.object({
  message: z
    .string()
    .min(1, "Please describe the bug")
    .max(1000, "Message must be less than 1000 characters"),
});

type BugReportForm = z.infer<typeof bugReportSchema>;

interface FloatingBugReportProps {
  className?: string;
}

/**
 * Renders a floating button that opens a dialog for submitting bug reports.
 *
 * The dialog validates the message length, posts the trimmed message along with the user's
 * userAgent and current URL to /api/bug-report, and shows a temporary success state on completion.
 * Keyboard shortcuts: open with Ctrl/Cmd + Shift + B, submit from the textarea with Ctrl/Cmd + Enter.
 *
 * @param className - Optional additional CSS class names applied to the fixed container
 * @returns The floating bug report UI (button trigger and dialog content)
 */
export function FloatingBugReport({ className }: FloatingBugReportProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const form = useForm<BugReportForm>({
    resolver: zodResolver(bugReportSchema),
    defaultValues: {
      message: "",
    },
  });

  // Keyboard shortcut: Ctrl/Cmd + Shift + B
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "B") {
        e.preventDefault();
        setIsOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const onSubmit = async (data: BugReportForm) => {
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/bug-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: data.message.trim(),
          userAgent: navigator.userAgent,
          url: window.location.href,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit bug report");
      }

      setIsSuccess(true);
      form.reset();

      // Auto-close after success
      setTimeout(() => {
        setIsSuccess(false);
        setIsOpen(false);
      }, 2000);
    } catch (err) {
      form.setError("message", {
        type: "manual",
        message: err instanceof Error ? err.message : "An error occurred",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      form.reset();
      setIsSuccess(false);
    }
  };

  return (
    <div className={cn("fixed bottom-4 left-4 z-50 ", className)}>
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button
            size="lg"
            className="h-10 w-10 sm:h-12 sm:w-12 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 group touch-manipulation cursor-pointer bg-boost-blue text-white hover:bg-boost-blue/80"
            aria-keyshortcuts="Control+Shift+B Meta+Shift+B"
            aria-label="Report a bug (Ctrl/Cmd+Shift+B)"
            title="Report a bug (Ctrl+Shift+B)"
          >
            <Bug className="h-5 w-5 sm:h-6 sm:w-6 group-hover:scale-110 transition-transform stroke-white" />
          </Button>
        </DialogTrigger>

        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bug className="h-5 w-5" />
              Report a Bug
            </DialogTitle>
            <DialogDescription>
              Found an issue? Let us know and we'll fix it as soon as possible.
            </DialogDescription>
          </DialogHeader>

          {isSuccess ? (
            <div className="flex items-center gap-2 text-green-600 py-4">
              <CheckCircle className="h-5 w-5" />
              <span>Bug report submitted successfully! We'll look into it.</span>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bug Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe the bug you encountered..."
                          className="min-h-[100px] resize-none"
                          disabled={isSubmitting}
                          maxLength={1000}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                              e.preventDefault();
                              if (field.value?.trim() && !isSubmitting) {
                                form.handleSubmit(onSubmit)();
                              }
                            }
                          }}
                          {...field}
                        />
                      </FormControl>
                      <div className="text-sm text-muted-foreground flex justify-between">
                        <span>{field.value?.length || 0}/1000 characters</span>
                        <span className="text-xs">
                          <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Ctrl+Enter</kbd> to
                          submit
                        </span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenChange(false)}
                    disabled={isSubmitting}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="flex-1 cursor-pointer">
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Submit
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
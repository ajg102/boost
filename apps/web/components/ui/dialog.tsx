"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import * as React from "react";

import { cn } from "lib/utils";

/**
 * Root dialog component that wraps Radix DialogPrimitive.Root.
 *
 * Renders a DialogPrimitive.Root, forwards all received props to it, and adds
 * a `data-slot="dialog"` attribute used for styling and integration hooks.
 */
function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

/**
 * Thin wrapper around Radix UI's Dialog.Trigger.
 *
 * Renders a Dialog.Trigger with a `data-slot="dialog-trigger"` attribute and forwards all provided props to the underlying Radix primitive.
 *
 * @returns A Dialog trigger element compatible with Radix UI Dialog.
 */
function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

/**
 * React wrapper around Radix `Dialog.Portal` that injects `data-slot="dialog-portal"` and forwards all props.
 */
function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

/**
 * A wrapper around Radix's Dialog.Close that injects the `data-slot="dialog-close"` attribute.
 *
 * Renders a dialog close trigger and forwards all props to `DialogPrimitive.Close`.
 */
function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

/**
 * Styled wrapper around Radix Dialog Overlay with built-in animations and a data-slot.
 *
 * Renders a DialogPrimitive.Overlay with default backdrop styling and state-based open/close animations, and adds `data-slot="dialog-overlay"` for styling hooks. Any additional props are forwarded to the underlying Radix overlay.
 *
 * @param className - Additional CSS class names to merge with the component's default overlay classes.
 * @returns The rendered dialog overlay element.
 */
function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className
      )}
      {...props}
    />
  );
}

/**
 * Dialog content wrapper that renders a portal, overlay, and styled dialog panel.
 *
 * Renders DialogPrimitive.Content inside a DialogPortal with a DialogOverlay and optional close button.
 * Forwards all other props to the underlying Radix Content element. Adds data-slot attributes for styling hooks.
 *
 * @param showCloseButton - When true (default), renders a top-right close button with accessible label "Close".
 */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
}) {
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200 sm:max-w-lg",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            type="button"
            data-slot="dialog-close"
            className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

/**
 * Container for dialog header content with default layout and spacing.
 *
 * Renders a div with data-slot="dialog-header" and default classes for a vertical layout,
 * small gap, and responsive text alignment. Any `className` provided will be merged with
 * the defaults; other div props are forwarded.
 *
 * @param className - Additional CSS classes appended to the default header styles.
 */
function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  );
}

/**
 * Container for dialog footer actions with responsive layout.
 *
 * Renders a div with `data-slot="dialog-footer"` and default styles that stack buttons
 * vertically on small screens (reverse order) and align them horizontally to the end on larger screens.
 *
 * @param className - Additional class names to merge with the component's default layout classes.
 * @param props - Any other div props are forwarded to the rendered element.
 */
function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

/**
 * Renders a styled dialog title using Radix's DialogPrimitive.Title.
 *
 * Accepts all props of `DialogPrimitive.Title`, merges the provided `className`
 * with the component's default typography classes, and adds `data-slot="dialog-title"`
 * for styling hooks.
 */
function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  );
}

/**
 * A styled wrapper around Radix's Dialog.Description that applies default muted typography
 * and a `data-slot="dialog-description"` attribute.
 *
 * Additional `className` and any other props are forwarded to the underlying element.
 *
 * @returns A Dialog description element suitable for use inside DialogContent.
 */
function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};

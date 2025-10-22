"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as React from "react";

import { cn } from "lib/utils";

/**
 * Root popover wrapper around Radix's Popover.Root.
 *
 * Renders PopoverPrimitive.Root with a `data-slot="popover"` attribute and forwards all received props.
 *
 * @returns The Popover root element (JSX.Element) configured with the provided Radix Popover props.
 */
function Popover({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

/**
 * Thin wrapper around Radix's Popover Trigger that injects a `data-slot="popover-trigger"` attribute.
 *
 * All received props are forwarded to `PopoverPrimitive.Trigger`.
 *
 * @returns A JSX element rendering the Radix Popover Trigger with the added data attribute.
 */
function PopoverTrigger({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

/**
 * Popover content rendered inside a Radix Portal with opinionated defaults and styling.
 *
 * Renders a PopoverPrimitive.Content inside PopoverPrimitive.Portal, merging the provided
 * `className` with the component's default utility classes and forwarding all other props.
 * Adds `data-slot="popover-content"`.
 *
 * @param align - Alignment of the content relative to the trigger (defaults to `"center"`).
 * @param sideOffset - Distance in pixels between the trigger and the content (defaults to `4`).
 * @returns A JSX element containing the popover content.
 */
function PopoverContent({
  className,
  align = "center",
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 w-72 origin-(--radix-popover-content-transform-origin) rounded-md border p-4 shadow-md outline-hidden",
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

/**
 * Thin wrapper around Radix Popover Anchor that forwards all props and sets `data-slot="popover-anchor"`.
 *
 * Forwards all received props to `PopoverPrimitive.Anchor`.
 */
function PopoverAnchor({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger };

"use client";

import * as LabelPrimitive from "@radix-ui/react-label";
import * as React from "react";

import { cn } from "lib/utils";

/**
 * Accessible Label component wrapping Radix UI's Label.Root with default styling.
 *
 * Renders a label element (data-slot="label") that applies a default set of Tailwind
 * utility classes and merges any provided `className`. All other props are forwarded
 * to `LabelPrimitive.Root`.
 *
 * @returns A JSX element representing the styled Radix Label root.
 */
function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Label };

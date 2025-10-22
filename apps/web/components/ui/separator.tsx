"use client";

import * as SeparatorPrimitive from "@radix-ui/react-separator";
import * as React from "react";

import { cn } from "lib/utils";

/**
 * A thin, styled separator that wraps Radix UI's Separator.Root.
 *
 * Renders a horizontal or vertical divider with sensible defaults and merges
 * incoming className and props onto the underlying Radix component.
 *
 * @param orientation - "horizontal" or "vertical"; defaults to "horizontal".
 * @param decorative - Whether the separator is decorative (affects accessibility); defaults to true.
 * @returns The rendered Separator.Root element.
 */
function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "bg-border shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px",
        className
      )}
      {...props}
    />
  );
}

export { Separator };

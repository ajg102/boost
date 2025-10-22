"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { CheckIcon } from "lucide-react";
import * as React from "react";

import { cn } from "lib/utils";

/**
 * A stylized checkbox component built on Radix UI that displays a centered check icon when checked.
 *
 * Renders a Radix Checkbox.Root with composed utility classes and forwards all received props to the Radix root,
 * allowing controlled or uncontrolled usage via standard Radix props. Uses `data-slot="checkbox"` and
 * `data-slot="checkbox-indicator"` to identify the root and indicator elements. Styling includes checked, focus,
 * invalid, disabled, and dark-mode variants; additional classes can be merged via `className`.
 *
 * @param className - Optional additional CSS classes to merge with the component's base styles.
 * @returns A JSX element representing the checkbox.
 */
function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer border-input dark:bg-input/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-[4px] border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current transition-none"
      >
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };

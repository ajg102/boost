"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";

import { cn } from "lib/utils";

/**
 * Tabs root wrapper around Radix Tabs primitive with a default vertical layout.
 *
 * Merges the provided `className` with the default "flex flex-col gap-2", applies `data-slot="tabs"`, and forwards all other props to `TabsPrimitive.Root`.
 *
 * @param className - Optional additional Tailwind classes to merge with the default layout.
 * @returns A `TabsPrimitive.Root` element with merged classes and forwarded props.
 */
function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

/**
 * Presentational wrapper around Radix Tabs List with preset Tailwind styling.
 *
 * Renders a `TabsPrimitive.List` with `data-slot="tabs-list"` and merges the provided
 * `className` with the component's default styles. All other props are forwarded
 * to the underlying Radix primitive.
 *
 * @param className - Additional class names to merge with the component's default styles.
 */
function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "bg-muted text-muted-foreground inline-flex h-9 w-fit items-center justify-center rounded-lg p-[3px]",
        className
      )}
      {...props}
    />
  );
}

/**
 * Styled wrapper around Radix's Tabs.Trigger that applies project default classes and forwards props.
 *
 * Renders a trigger button for a tab with predefined Tailwind styles (including active, focus, dark-mode, and disabled states),
 * sets data-slot="tabs-trigger" for Radix slot targeting, and forwards all other props to the underlying Radix primitive.
 *
 * @param className - Additional CSS classes to merge with the component's default classes.
 */
function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "data-[state=active]:bg-background dark:data-[state=active]:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:outline-ring dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 text-foreground dark:text-muted-foreground inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:shadow-sm [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  );
}

/**
 * Styled wrapper around Radix `TabsPrimitive.Content` for the tab panel content area.
 *
 * Renders a `TabsPrimitive.Content` element with a default className of `"flex-1 outline-none"`,
 * applies `data-slot="tabs-content"` for Radix slot targeting, and forwards all other props.
 *
 * @param className - Optional additional class names that are merged with the default classes.
 * @returns A React element rendering the tab content container.
 */
function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger };

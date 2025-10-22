"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import * as React from "react";

import { cn } from "lib/utils";

/**
 * Re-exports Radix UI's Select root element with a testing hook.
 *
 * This component is a thin wrapper around `@radix-ui/react-select`'s `Select.Root`.
 * It forwards all received props to the underlying Radix Root and adds a
 * `data-slot="select"` attribute for styling/testing hooks.
 *
 * @returns A JSX element that renders the Radix Select root.
 */
function Select({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />;
}

/**
 * Wrapper around Radix UI's Select.Group that forwards all props and sets a data-slot.
 *
 * Returns a styled Select group element with data-slot="select-group"; all received
 * props are passed through to the underlying Radix primitive.
 *
 * @returns The rendered Select group element.
 */
function SelectGroup({ ...props }: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

/**
 * Thin wrapper around Radix `Select.Value` that forwards all props and adds a `data-slot="select-value"`.
 *
 * This component is a passthrough to `@radix-ui/react-select`'s `Value` primitive and exists to provide a
 * consistent data-slot attribute for styling and testing.
 *
 * @returns The rendered Select Value element.
 */
function SelectValue({ ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

/**
 * A styled wrapper around Radix Select.Trigger that adds size control, default icon, and project-specific classes.
 *
 * The component forwards all props to Radix's Select.Trigger, sets `data-slot="select-trigger"`,
 * and attaches a `data-size` attribute used by CSS to adjust height and spacing. It also renders a
 * trailing chevron-down icon and merges incoming `className` with the component's base styles.
 *
 * @param size - Visual size of the trigger; `"default"` (h-9) or `"sm"` (h-8). Controls the `data-size` attribute used by CSS.
 * @param className - Additional class names merged into the trigger's base styles.
 * @returns A JSX element rendering the configured Select trigger.
 */
function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: "sm" | "default";
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "border-input data-[placeholder]:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex w-fit items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-4 opacity-50" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

/**
 * Renders the select dropdown content inside a Portal with built-in animations, scrolling controls, and responsive sizing.
 *
 * When `position` is `"popper"` the content applies small translations for positioning and constrains the viewport to the trigger's dimensions; otherwise it behaves like the default Radix content positioning.
 *
 * @param position - If `"popper"`, applies popper-like translations and viewport sizing tied to the trigger (default: `"popper"`).
 * @returns The Select content element (wrapped in a Portal) with scroll buttons and a viewport that hosts `children`.
 */
function SelectContent({
  className,
  children,
  position = "popper",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          "bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-[var(--radix-select-content-available-height)] min-w-[8rem] origin-[var(--radix-select-content-transform-origin)] overflow-x-hidden overflow-y-auto rounded-md border shadow-md",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className
        )}
        position={position}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1"
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

/**
 * A styled wrapper around Radix Select's Label primitive.
 *
 * Renders a label for select groups/items with project-standard styling and a `data-slot="select-label"` attribute.
 *
 * The component forwards all props to `SelectPrimitive.Label`; pass `className` to extend or override the default styles.
 */
function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("text-muted-foreground px-2 py-1.5 text-xs", className)}
      {...props}
    />
  );
}

/**
 * Renders a styled Select item with a right-aligned check indicator and item text.
 *
 * Wraps `SelectPrimitive.Item`, applying the component's default utility classes and `data-slot="select-item"`.
 * When selected, an inline check (CheckIcon) is shown via `SelectPrimitive.ItemIndicator`; the visible label/content
 * is rendered through `SelectPrimitive.ItemText`.
 *
 * @param className - Additional CSS classes merged with the component's defaults.
 * @param children - Visible label/content for the select item.
 * @returns The rendered Select item element.
 */
function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "focus:bg-accent focus:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className
      )}
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

/**
 * Styled wrapper around Radix Select Separator.
 *
 * Renders a thin, non-interactive separator line with project-specific classes and a `data-slot="select-separator"` attribute. Forwards all native Radix Separator props to the underlying primitive.
 *
 * @returns A React element rendering the styled Radix Select Separator.
 */
function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("bg-border pointer-events-none -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

/**
 * Styled wrapper around Radix's Select ScrollUpButton that centers an up chevron.
 *
 * Renders a Select.ScrollUpButton with project styling and a centered ChevronUpIcon.
 * Forwards all received props to the underlying Radix component and adds a
 * `data-slot="select-scroll-up-button"` attribute for targeting.
 *
 * @returns The rendered scroll-up button element.
 */
function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn("flex cursor-default items-center justify-center py-1", className)}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  );
}

/**
 * Renders a styled Select scroll-down button for the dropdown.
 *
 * Uses Radix's Select.ScrollDownButton with data-slot="select-scroll-down-button",
 * centers a ChevronDownIcon, merges the provided `className` with default layout classes,
 * and forwards all other props to the underlying Radix primitive.
 *
 * @param className - Additional CSS classes to append to the default classes.
 */
function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn("flex cursor-default items-center justify-center py-1", className)}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};

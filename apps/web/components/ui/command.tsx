"use client";

import { Command as CommandPrimitive } from "cmdk";
import { SearchIcon } from "lucide-react";
import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { cn } from "lib/utils";

/**
 * Wrapper around the `cmdk` Command primitive that applies default styling and forwards props.
 *
 * Renders a `CommandPrimitive` with `data-slot="command"` and a set of base classes for layout,
 * sizing, and appearance. Any `className` passed will be merged with the base classes; all other
 * props are forwarded to the underlying `CommandPrimitive`.
 *
 * @returns A styled `CommandPrimitive` React element ready to host command palette children.
 */
function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn(
        "bg-popover text-popover-foreground flex h-full w-full flex-col overflow-hidden rounded-md",
        className
      )}
      {...props}
    />
  );
}

/**
 * Renders a Dialog-wrapped command palette using the Command primitives.
 *
 * This component composes a Dialog and DialogContent to host the Command UI,
 * injecting an accessible (visually hidden) header with the provided title and
 * description. The provided `children` are rendered inside the themed Command
 * container; any `className` is merged into the DialogContent root.
 *
 * @param title - Title text for the dialog header (used in an sr-only DialogTitle). Defaults to `"Command Palette"`.
 * @param description - Description text for the dialog header (used in an sr-only DialogDescription). Defaults to `"Search for a command to run..."`.
 * @param children - Command primitives and related elements to display inside the palette.
 * @param className - Additional class names merged onto DialogContent to customize layout/styling.
 * @param showCloseButton - Whether DialogContent should render its close control. Defaults to `true`.
 * @returns A React element rendering the dialog-based command palette.
 */
function CommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof Dialog> & {
  title?: string;
  description?: string;
  className?: string;
  showCloseButton?: boolean;
}) {
  return (
    <Dialog {...props}>
      <DialogContent
        className={cn("overflow-hidden p-0", className)}
        showCloseButton={showCloseButton}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Command className="[&_[cmdk-group-heading]]:text-muted-foreground **:data-[slot=command-input-wrapper]:h-12 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group]]:px-2 [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Render a styled command palette input with a leading search icon.
 *
 * Renders a wrapper containing a lucide SearchIcon and a cmdk `CommandPrimitive.Input`
 * (data-slot="command-input") pre-styled for the command palette. Forward all props
 * to the underlying input so callers can control value, event handlers, and other input attributes.
 *
 * @param className - Optional className appended to the input's base styling.
 * @returns A JSX element containing the input and its icon.
 */
function CommandInput({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="flex h-9 items-center gap-2 border-b px-3">
      <SearchIcon className="size-4 shrink-0 opacity-50" />
      <CommandPrimitive.Input
        data-slot="command-input"
        className={cn(
          "placeholder:text-muted-foreground flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    </div>
  );
}

/**
 * Styled wrapper around `CommandPrimitive.List` that constrains height and enables vertical scrolling.
 *
 * Renders the cmdk List primitive with `data-slot="command-list"` and default styles to limit height
 * (max 300px) and allow vertical scrolling while hiding horizontal overflow. All props are forwarded
 * to the underlying primitive; any provided `className` is merged with the defaults.
 */
function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn("max-h-[300px] scroll-py-1 overflow-x-hidden overflow-y-auto", className)}
      {...props}
    />
  );
}

/**
 * Renders the cmdk empty-state slot shown when no command items match the query.
 *
 * Forwards all props to `CommandPrimitive.Empty`, and applies `data-slot="command-empty"`
 * plus default padding and center-aligned small text styling.
 *
 * @returns A React element for the command palette empty placeholder.
 */
function CommandEmpty({ ...props }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className="py-6 text-center text-sm"
      {...props}
    />
  );
}

/**
 * Group wrapper for command palette items using cmdk's Group slot.
 *
 * Renders a CommandPrimitive.Group with `data-slot="command-group"`, applies
 * default styling for group headings and layout, merges any provided `className`,
 * and forwards all other props to the underlying primitive.
 */
function CommandGroup({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        "text-foreground [&_[cmdk-group-heading]]:text-muted-foreground overflow-hidden p-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium",
        className
      )}
      {...props}
    />
  );
}

/**
 * Renders a styled command-palette separator.
 *
 * This is a thin wrapper around `CommandPrimitive.Separator` that applies
 * the palette's default separator styling and `data-slot="command-separator"`.
 * All other props (including event handlers and additional className) are forwarded to the underlying primitive.
 *
 * @returns A React element for the separator.
 */
function CommandSeparator({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return (
    <CommandPrimitive.Separator
      data-slot="command-separator"
      className={cn("bg-border -mx-1 h-px", className)}
      {...props}
    />
  );
}

/**
 * A styled wrapper around `CommandPrimitive.Item` representing a single command entry.
 *
 * Renders a command palette item with predefined styling for selected and disabled states,
 * applies `data-slot="command-item"` for cmdk integration, and forwards all received props
 * to the underlying `CommandPrimitive.Item`.
 *
 * The styling supports leading icons (SVGs), spacing, and state-based selectors:
 * - `data-selected="true"` applies accent background and foreground styles.
 * - `data-disabled="true"` disables pointer events and reduces opacity.
 *
 * @remarks
 * Pass any native `CommandPrimitive.Item` props (including `onSelect`, `value`, `disabled`, etc.)
 * through this component.
 */
function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  );
}

/**
 * Renders a right-aligned keyboard shortcut label for a command item.
 *
 * The component emits a `<span>` with `data-slot="command-shortcut"` and a set of
 * muted, small-text styles. All props are forwarded to the underlying `<span>`;
 * the `className` prop is merged with the component's default classes.
 */
function CommandShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-shortcut"
      className={cn("text-muted-foreground ml-auto text-xs tracking-widest", className)}
      {...props}
    />
  );
}

export {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
};

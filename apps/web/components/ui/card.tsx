import * as React from "react";

import { cn } from "lib/utils";

/**
 * Card container component that renders a stylized div for card layout.
 *
 * Renders a div with data-slot="card" and a set of default utility classes (background, foreground, flex column layout, spacing, rounded border, padding, and shadow). Any `className` passed in is merged with the defaults; all other props are forwarded to the underlying div.
 *
 * @param className - Additional CSS class names to merge with the component's defaults.
 * @returns A JSX element representing the card container.
 */
function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn(
        "bg-card text-card-foreground flex flex-col gap-6 rounded-xl border py-6 shadow-sm",
        className
      )}
      {...props}
    />
  );
}

/**
 * Card header container used inside a Card to layout title, description and actions.
 *
 * Renders a div with data-slot="card-header" and a two-row grid layout optimized for a
 * title/description column plus an optional `CardAction` slot. Merges any incoming
 * `className` with the component's default utility classes and forwards all other div props.
 *
 * @returns A JSX element representing the card header container.
 */
function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-[data-slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
        className
      )}
      {...props}
    />
  );
}

/**
 * Renders the card's title slot: a single-line, prominent title container.
 *
 * Applies `leading-none font-semibold` by default, merges any provided `className`, and forwards all other props to the underlying `div`. Includes `data-slot="card-title"` to support slot-based composition.
 *
 * @param className - Optional additional CSS classes to apply to the title container.
 */
function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("leading-none font-semibold", className)}
      {...props}
    />
  );
}

/**
 * A small, muted description text block used inside a Card.
 *
 * Renders a div with `data-slot="card-description"`, applies compact muted text styles,
 * merges any `className` passed in with the default classes, and forwards all other div props.
 *
 * @param className - Additional CSS classes to merge with the component's default styling.
 */
function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

/**
 * A slot component that positions action controls (e.g., buttons) in the card header.
 *
 * Renders a div with `data-slot="card-action"` and grid classes that align content to the top-right
 * of the header area. Any `className` passed in is merged with the default positioning classes,
 * and all other props are forwarded to the underlying div.
 */
function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)}
      {...props}
    />
  );
}

/**
 * Container for card content that applies horizontal padding and exposes a slot for composition.
 *
 * @param className - Additional CSS classes merged with the default horizontal padding (`px-6`).
 * @returns A `div` element with `data-slot="card-content"` used to group a card's main content.
 */
function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-6", className)} {...props} />;
}

/**
 * Card footer slot used to align actions and metadata.
 *
 * Renders a div with `data-slot="card-footer"` that lays out children in a horizontal row
 * (center-aligned) and adds horizontal padding. When a top border is present, additional
 * top padding is applied. All standard div props (including `className`) are forwarded.
 */
function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center px-6 [.border-t]:pt-6", className)}
      {...props}
    />
  );
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };

"use client";

import { Button } from "./button";

/**
 * Renders a full-width outline "Go Back" button that navigates to the previous browser history entry when clicked.
 *
 * Navigates to the previous page when executed in a browser environment; does nothing during server-side rendering.
 *
 * @returns The rendered Button JSX element.
 */
export function BackButton() {
  return (
    <Button
      variant="outline"
      className="w-full"
      onClick={() => {
        if (typeof window !== "undefined") {
          window.history.back();
        }
      }}
    >
      Go Back
    </Button>
  );
}
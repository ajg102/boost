"use client";

import { Button } from "components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

interface BackNavigationButtonProps {
  label?: string;
  variant?: "default" | "outline" | "ghost" | "secondary";
}

/**
 * Renders a button that navigates back in the browser history when clicked.
 *
 * @param label - Text shown inside the button; defaults to `"Back"`.
 * @param variant - Visual variant of the button; one of `"default" | "outline" | "ghost" | "secondary"`. Defaults to `"outline"`.
 * @returns The button element that triggers a history back navigation on click.
 */
export function BackNavigationButton({
  label = "Back",
  variant = "outline",
}: BackNavigationButtonProps) {
  const router = useRouter();

  return (
    <Button variant={variant} onClick={() => router.back()} className="gap-2">
      <ArrowLeft className="h-4 w-4" />
      {label}
    </Button>
  );
}
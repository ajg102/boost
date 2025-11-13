"use client";

import { Button } from "components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

interface BackNavigationButtonProps {
  label?: string;
  variant?: "default" | "outline" | "ghost" | "secondary";
}

/**
 * A client component that provides a back navigation button using Next.js router.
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

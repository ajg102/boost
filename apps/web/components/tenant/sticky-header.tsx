"use client";

import { Button } from "components/ui/button";
import { cn } from "lib/utils";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

interface StickyHeaderProps {
  children: React.ReactNode;
  className?: string;
  /**
   * Optional back button configuration. If a string is provided, it will be used as the href.
   * If true, it will use router.back(). If false or undefined, no back button is shown.
   */
  backButton?: boolean | string;
  /**
   * Custom back button label. Defaults to "Back".
   */
  backLabel?: string;
}

/**
 * A sticky header component that remains visible when scrolling.
 * Features a translucent background with backdrop blur for a modern look.
 * Perfect for housing h1 tags and navigation buttons.
 *
 * @param children - Content to render in the header (typically h1 tags and buttons)
 * @param className - Additional CSS classes to apply
 * @param backButton - If true, shows a back button using router.back(). If a string, uses it as href. If false/undefined, no back button.
 * @param backLabel - Custom label for the back button (defaults to "Back")
 * @returns A sticky header element with translucent background
 */
export function StickyHeader({
  children,
  className,
  backButton,
  backLabel = "Back",
}: StickyHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-10 w-full border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60",
        "transition-colors duration-200",
        className
      )}
    >
      <div className="flex items-center gap-4 px-4 py-3">
        {backButton && (
          <>
            {typeof backButton === "string" ? (
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0"
                asChild
              >
                <Link href={backButton} className="flex items-center gap-1">
                  <ChevronLeft className="h-4 w-4" />
                  <span>{backLabel}</span>
                </Link>
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBack}
                className="shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>{backLabel}</span>
              </Button>
            )}
          </>
        )}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </header>
  );
}

interface StickyHeaderTitleProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * A title component designed to be used within StickyHeader.
 * Typically wraps h1 tags with proper styling.
 *
 * @param children - Title content (typically an h1 tag)
 * @param className - Additional CSS classes to apply
 * @returns A styled title container
 */
export function StickyHeaderTitle({ children, className }: StickyHeaderTitleProps) {
  return <div className={cn("flex items-center gap-2", className)}>{children}</div>;
}

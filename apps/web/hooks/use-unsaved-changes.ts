"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

interface UseUnsavedChangesOptions {
  hasUnsavedChanges: boolean;
  message?: string;
}

export function useUnsavedChanges({
  hasUnsavedChanges,
  message = "You have unsaved changes. Are you sure you want to leave?",
}: UseUnsavedChangesOptions) {
  const router = useRouter();
  const originalPush = useRef(router.push);
  const originalReplace = useRef(router.replace);
  const originalBack = useRef(router.back);
  const originalForward = useRef(router.forward);

  useEffect(() => {
    if (!hasUnsavedChanges || process.env.NODE_ENV === "development") return;

    // Override router methods to show confirmation
    const handleNavigation = (method: () => void) => {
      if (window.confirm(message)) {
        method();
      }
    };

    router.push = (href: string) => {
      if (hasUnsavedChanges) {
        handleNavigation(() => originalPush.current(href));
      } else {
        originalPush.current(href);
      }
    };

    router.replace = (href: string) => {
      if (hasUnsavedChanges) {
        handleNavigation(() => originalReplace.current(href));
      } else {
        originalReplace.current(href);
      }
    };

    router.back = () => {
      if (hasUnsavedChanges) {
        handleNavigation(() => originalBack.current());
      } else {
        originalBack.current();
      }
    };

    router.forward = () => {
      if (hasUnsavedChanges) {
        handleNavigation(() => originalForward.current());
      } else {
        originalForward.current();
      }
    };

    // Handle browser back/forward buttons
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
      return message;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      // Restore original methods
      router.push = originalPush.current;
      router.replace = originalReplace.current;
      router.back = originalBack.current;
      router.forward = originalForward.current;

      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges, message, router]);
}

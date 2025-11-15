"use client";

import { Button } from "components/ui/button";
import throttle from "lodash.throttle";
import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

interface ScrollToTopProps {
  /**
   * The scroll threshold in pixels. The button will appear after scrolling this many pixels.
   * @default 400
   */
  threshold?: number;
  /**
   * Additional CSS classes to apply to the button container
   */
  className?: string;
  /**
   * The position of the button
   * @default "bottom-right"
   */
  position?: "bottom-right" | "bottom-left" | "top-right" | "top-left";
}

/**
 * Render a fixed circular button that appears after scrolling past a threshold and scrolls the page to the top when clicked.
 *
 * @param threshold - Scroll distance in pixels required before the button appears. Default is `400`.
 * @param className - Additional CSS classes applied to the button container.
 * @param position - Button placement: `"bottom-right"`, `"bottom-left"`, `"top-right"`, or `"top-left"`. Default is `"bottom-right"`.
 * @returns The button element when visible, or `null` when hidden.
 */
export function ScrollToTop({
  threshold = 400,
  className = "",
  position = "bottom-right",
}: ScrollToTopProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > threshold);
    };

    const throttledHandler = throttle(toggleVisibility, 100);

    window.addEventListener("scroll", throttledHandler, { passive: true });

    return () => {
      throttledHandler.cancel();
      window.removeEventListener("scroll", throttledHandler);
    };
  }, [threshold]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const positionClasses = {
    "bottom-right": "bottom-6 right-6",
    "bottom-left": "bottom-6 left-6",
    "top-right": "top-6 right-6",
    "top-left": "top-6 left-6",
  };

  if (!isVisible) {
    return null;
  }

  return (
    <Button
      onClick={scrollToTop}
      size="icon"
      className={`fixed ${positionClasses[position]} z-50 rounded-full shadow-lg transition-all duration-300 hover:scale-110 ${className}`}
      aria-label="Scroll to top"
    >
      <ArrowUp className="h-5 w-5" />
    </Button>
  );
}
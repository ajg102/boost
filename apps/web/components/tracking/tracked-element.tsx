"use client";

import {
  forwardRef,
  useCallback,
  useRef,
  type ElementType,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useTrackingContext } from "./tracking-provider";
import type { ClickTrackingProps } from "./types";

interface TrackedElementProps extends ClickTrackingProps {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  onClick?: (event: MouseEvent) => void;
  tenantId?: string; // Optional tenant id for tenant-specific tracking
  programId?: string; // Optional program id for program-specific tracking
  userId?: string; // Optional user ID override
  sessionId?: string; // Optional user session ID override
  [key: string]: any;
}

/**
 * A wrapper component that automatically tracks click events on any element.
 * Can be used to wrap buttons, links, divs, or any other clickable element.
 *
 * @example
 * ```tsx
 * <TrackedElement eventName="button_click" properties={{ section: "hero" }}>
 *   <button>Click me</button>
 * </TrackedElement>
 *
 * <TrackedElement
 *   as="a"
 *   href="/pricing"
 *   eventName="pricing_link_click"
 *   properties={{ source: "header" }}
 * >
 *   View Pricing
 * </TrackedElement>
 * ```
 */
export const TrackedElement = forwardRef<HTMLElement, TrackedElementProps>(
  (
    {
      children,
      as: Component = "div",
      eventName = "click",
      properties = {},
      enabled = true,
      elementId,
      elementType,
      elementText,
      url,
      onClick,
      className,
      tenantId,
      programId,
      userId,
      sessionId,
      ...props
    },
    ref
  ) => {
    const { track } = useTrackingContext();
    const elementRef = useRef<HTMLElement>(null);

    const handleClick = useCallback(
      async (event: MouseEvent) => {
        // Call the original onClick handler first
        if (onClick) {
          onClick(event);
        }

        // Track the click if enabled
        if (enabled && elementRef.current) {
          const trackingProps = {
            element_id: elementId || elementRef.current.id || null,
            element_type: elementType || elementRef.current.tagName.toLowerCase(),
            element_text:
              elementText || elementRef.current.textContent?.trim().substring(0, 100) || null,
            url: url || (elementRef.current as HTMLAnchorElement).href || null,
            // Add tenant id if provided as prop
            ...(tenantId && { tenant_id: tenantId }),
            ...(programId && { program_id: programId }),
            // Add user session ID if provided as prop
            ...(userId && { user_id: userId }),
            ...(sessionId && { session_id: sessionId }),
            ...properties,
          };

          await track(eventName, trackingProps);
        }
      },
      [
        enabled,
        eventName,
        elementId,
        elementType,
        elementText,
        url,
        properties,
        track,
        onClick,
        tenantId,
        userId,
        sessionId,
      ]
    );

    // Combine refs
    const combinedRef = useCallback(
      (node: HTMLElement) => {
        elementRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    return (
      <Component ref={combinedRef} className={className} onClick={handleClick} {...props}>
        {children}
      </Component>
    );
  }
);

TrackedElement.displayName = "TrackedElement";

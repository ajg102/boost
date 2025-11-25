"use client";

import DOMPurify from "dompurify";
import { useEffect, useState } from "react";

interface SanitizedHtmlProps {
  html: string;
  className?: string;
}

/**
 * Client-side component that sanitizes HTML content before rendering to prevent XSS attacks.
 *
 * @param html - Raw HTML string to sanitize and render
 * @param className - Optional CSS classes to apply to the container
 */
export function SanitizedHtml({ html, className }: SanitizedHtmlProps) {
  const [sanitizedHtml, setSanitizedHtml] = useState<string>("");

  useEffect(() => {
    if (!html) {
      setSanitizedHtml("");
      return;
    }

    // Convert newlines to <br> tags before sanitizing
    // This preserves line breaks in the content. The CSS white-space: pre-line
    // will also help preserve newlines, but converting to <br> ensures compatibility
    // with content that might not have proper HTML structure.
    const htmlWithBreaks = html.replace(/\n/g, "<br>");

    // Sanitize HTML on the client side
    const clean = DOMPurify.sanitize(htmlWithBreaks, {
      ALLOWED_TAGS: [
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "p",
        "br",
        "strong",
        "em",
        "u",
        "s",
        "ul",
        "ol",
        "li",
        "a",
        "img",
        "blockquote",
        "code",
        "pre",
        "hr",
        "div",
        "span",
      ],
      ALLOWED_ATTR: [
        "href",
        "title",
        "alt",
        "src",
        "class",
        "id",
        "target",
        "rel",
        "width",
        "height",
      ],
      ALLOWED_URI_REGEXP:
        /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|data):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
      ADD_ATTR: ["target"], // Allow target attribute for links
    });

    setSanitizedHtml(clean);
  }, [html]);

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{
        __html: sanitizedHtml,
      }}
    />
  );
}

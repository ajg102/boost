import type { FormFieldType } from "@boost/types";
import { format } from "date-fns";

/**
 * Formats a form field value for display in summary/review views.
 * Handles various field types including arrays, objects (addresses), dates, currency, etc.
 *
 * @param value - The raw value from the form (can be any type)
 * @param type - Optional field type for type-specific formatting
 * @param options - Optional configuration object
 * @param options.otherValue - Optional value for the "_other" field when main value is "other" (for select/radio with enable_other)
 * @param options.locale - Optional locale for formatting (defaults to "en-US")
 * @param options.enable_other - Optional flag indicating if the field has an "other" option enabled
 * @returns A human-readable string representation of the value
 */
export function formatDisplayValue(
  value: unknown,
  type?: FormFieldType,
  options?: {
    otherValue?: unknown;
    locale?: string;
    enable_other?: boolean;
  }
): string {
  const locale = options?.locale || "en-US";
  const otherValue = options?.otherValue;
  // Handle null/undefined
  if (value === null || value === undefined) {
    return "No answer provided";
  }

  // Handle arrays (multiselect, checkbox)
  if (Array.isArray(value)) {
    // Filter out empty values and format, checking for "Other:" prefix
    const formatted = value
      .filter((v) => v !== null && v !== undefined && v !== "")
      .map((v) => {
        // If value already starts with "Other:", keep it as is (from multiselect/checkbox)
        const str = String(v);
        return str.startsWith("Other:") ? str : str;
      });

    // For multiselect/checkbox with enable_other, add otherValue if it exists and isn't already in the array
    if (
      options?.enable_other &&
      otherValue !== undefined &&
      otherValue !== null &&
      String(otherValue).trim().length > 0
    ) {
      const otherStr = String(otherValue).trim();
      // Check if "Other:" prefixed value is already in the array
      const hasOtherInArray = formatted.some(
        (v) => String(v).startsWith("Other:") && String(v).substring(7).trim() === otherStr
      );
      if (!hasOtherInArray) {
        formatted.push(`Other: ${otherStr}`);
      }
    }

    // If no values after processing, return "No answer provided"
    if (formatted.length === 0) {
      return "No answer provided";
    }

    return formatted.join(", ");
  }

  // Handle objects (address fields, other values)
  if (typeof value === "object" && value !== null && !(value instanceof Date)) {
    const obj = value as Record<string, unknown>;

    // Check if it's an "other" value object (for select/radio with enable_other)
    if ("other" in obj && (type === "select" || type === "radio")) {
      const otherVal = obj.other;
      if (otherVal && String(otherVal).trim()) {
        return `Other: ${String(otherVal).trim()}`;
      }
      return "No answer provided";
    }

    // Check if it's an address object (has street, city, etc.)
    if ("street" in obj || "city" in obj || "state" in obj || "zip" in obj || "country" in obj) {
      const parts: string[] = [];
      if (obj.street) parts.push(String(obj.street));
      if (obj.unit) parts.push(String(obj.unit));
      const cityState = [obj.city, obj.state].filter(Boolean).map(String).join(", ");
      if (cityState) parts.push(cityState);
      const zipCountry = [obj.zip, obj.country].filter(Boolean).map(String).join(" ");
      if (zipCountry) parts.push(zipCountry);

      return parts.length > 0 ? parts.join(", ") : "No answer provided";
    }

    // Generic object handling - format key-value pairs
    const entries = Object.entries(obj)
      .filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(([key, val]) => `${key}: ${String(val)}`);
    return entries.length > 0 ? entries.join(", ") : "No answer provided";
  }

  // Handle Date objects
  if (value instanceof Date) {
    if (isNaN(value.getTime())) {
      return "Invalid date";
    }
    // Format based on field type if available
    if (type === "datetime") {
      const timeStr = new Intl.DateTimeFormat(locale, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(value);
      return `${format(value, "PPP")} at ${timeStr}`;
    } else if (type === "time") {
      return new Intl.DateTimeFormat(locale, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(value);
    } else if (type === "date") {
      // Date fields should never show time
      return format(value, "PPP");
    } else {
      // Default to date only (no time)
      return format(value, "PPP");
    }
  }

  // Handle date strings (ISO format or datetime-local format)
  if (typeof value === "string") {
    // Check if it's a date/datetime string
    const dateMatch = value.match(/^\d{4}-\d{2}-\d{2}/);
    if (dateMatch) {
      try {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          // Prioritize field type for formatting
          if (type === "datetime") {
            const timeStr = new Intl.DateTimeFormat(locale, {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            }).format(date);
            return `${format(date, "PPP")} at ${timeStr}`;
          } else if (type === "time") {
            return new Intl.DateTimeFormat(locale, {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            }).format(date);
          } else if (type === "date") {
            // Date fields should never show time
            return format(date, "PPP");
          } else if (value.includes("T")) {
            // Fallback: if no field type but has time component, show datetime
            const timeStr = new Intl.DateTimeFormat(locale, {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            }).format(date);
            return `${format(date, "PPP")} at ${timeStr}`;
          } else {
            // Default to date only
            return format(date, "PPP");
          }
        }
      } catch {
        // Fall through to string handling
      }
    }

    // Handle time strings (HH:MM format)
    if (type === "time" && /^\d{2}:\d{2}/.test(value)) {
      // Parse time string and format with locale
      try {
        const [hours, minutes] = value.split(":").map(Number);
        const date = new Date();
        date.setHours(hours, minutes, 0, 0);
        return new Intl.DateTimeFormat(locale, {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }).format(date);
      } catch {
        // Fallback to original value if parsing fails
        return value;
      }
    }
  }

  // Handle boolean values
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  // Handle numbers (integer, decimal, currency, slider, rating)
  if (typeof value === "number") {
    if (type === "currency") {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value);
    }
    // For rating, show as "X out of 5" or just the number
    if (type === "rating") {
      return `${value} out of 5`;
    }
    // For other numbers, format with appropriate decimals
    // Check if it's an integer
    if (Number.isInteger(value)) {
      return String(value);
    }
    // For decimals, show up to 2 decimal places
    return value.toFixed(2).replace(/\.?0+$/, "");
  }

  // Handle strings (text, email, url, textarea, phone, select, radio, currency)
  if (typeof value === "string") {
    // Handle "other" option for select/radio fields - display the _other value
    // If value is "other" and otherValue is provided, assume enable_other is true
    if (
      value === "other" &&
      (type === "select" || type === "radio") &&
      otherValue !== undefined &&
      otherValue !== null &&
      String(otherValue).trim().length > 0
    ) {
      return String(otherValue).trim();
    }

    // Handle currency strings - parse and format with currency symbol
    if (type === "currency") {
      const trimmed = value.trim();
      if (trimmed.length === 0) {
        return "No answer provided";
      }
      const numValue = parseFloat(trimmed);
      if (!isNaN(numValue)) {
        return new Intl.NumberFormat(locale, {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(numValue);
      }
      // If parsing fails, return as-is (might already have currency symbol)
      return trimmed;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : "No answer provided";
  }

  // Fallback for any other type
  return String(value);
}

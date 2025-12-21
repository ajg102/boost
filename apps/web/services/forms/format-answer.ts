import type { FormAnswer } from "@boost/types";

const formatAnswer = (
  answer: Pick<FormAnswer, "value_json" | "field_type" | "question_key" | "option_key">,
  answersMap: Record<string, unknown>
) => {
  const valueJson = answer.value_json;
  const fieldType = answer.field_type as string;

  // Marshall data based on field type
  switch (fieldType) {
    case "text":
    case "textarea":
    case "email": {
      // Text fields store value in text property
      const textValue =
        valueJson && typeof valueJson === "object" && "text" in valueJson
          ? (valueJson as { text: unknown }).text
          : null;
      answersMap[answer.question_key] = (textValue as string) || "";
      break;
    }

    case "phone":
    case "url": {
      // Phone and URL fields can be stored as { text: value } or { raw: value }
      let textValue: string | null = null;

      if (valueJson && typeof valueJson === "object") {
        if ("text" in valueJson) {
          textValue = (valueJson as { text: unknown }).text as string;
        } else if ("raw" in valueJson) {
          // Handle phone/url stored as { raw: value }
          const rawValue = (valueJson as { raw: unknown }).raw;
          textValue = rawValue != null ? String(rawValue) : null;
        }
      } else if (typeof valueJson === "string") {
        textValue = valueJson;
      }

      answersMap[answer.question_key] = textValue || "";
      break;
    }

    case "select":
    case "radio": {
      // Single select - return single value, not array
      if (valueJson && typeof valueJson === "object" && "other" in valueJson) {
        // Handle "other" option - store main field as "other" and _other field with the value
        const otherValue = (valueJson as { other: unknown }).other;
        answersMap[answer.question_key] = "other";
        if (otherValue) {
          answersMap[`${answer.question_key}_other`] = String(otherValue);
        }
      } else if (valueJson && typeof valueJson === "object" && "selected" in valueJson) {
        const selected = (valueJson as { selected: unknown }).selected;
        if (Array.isArray(selected)) {
          answersMap[answer.question_key] = (selected[0] as string) || "";
        } else {
          answersMap[answer.question_key] = "";
        }
      } else if (answer.option_key) {
        answersMap[answer.question_key] = answer.option_key;
      } else {
        answersMap[answer.question_key] = "";
      }
      break;
    }

    case "checkbox":
    case "multiselect": {
      // Multi-select - return array
      if (valueJson && typeof valueJson === "object" && "selected" in valueJson) {
        const selected = (valueJson as { selected: unknown }).selected;
        const selectedArray = Array.isArray(selected) ? (selected as string[]) : [];

        // Separate regular options from "Other:" prefixed values
        const regularOptions: string[] = [];
        let otherValue: string | null = null;

        selectedArray.forEach((item) => {
          if (typeof item === "string" && item.startsWith("Other: ")) {
            otherValue = item.substring(7); // Remove "Other: " prefix
          } else {
            regularOptions.push(item);
          }
        });

        answersMap[answer.question_key] = regularOptions;
        if (otherValue) {
          answersMap[`${answer.question_key}_other`] = otherValue;
        }
      } else {
        answersMap[answer.question_key] = [];
      }
      break;
    }

    case "number":
    case "integer":
    case "decimal":
    case "currency":
    case "slider":
    case "rating": {
      // Number fields - handle both raw values and direct numbers
      let numberValue: number | string = "";

      if (valueJson && typeof valueJson === "object" && "raw" in valueJson) {
        const rawValue = (valueJson as { raw: unknown }).raw;
        if (typeof rawValue === "number") {
          numberValue = rawValue;
        } else if (typeof rawValue === "string" && fieldType === "currency") {
          // Currency might be stored as a string, try to parse it
          const parsed = parseFloat(rawValue);
          numberValue = isNaN(parsed) ? "" : parsed;
        }
      } else if (typeof valueJson === "number") {
        numberValue = valueJson;
      } else if (typeof valueJson === "string" && fieldType === "currency") {
        // Currency might be stored as a string directly
        const parsed = parseFloat(valueJson);
        numberValue = isNaN(parsed) ? "" : parsed;
      }

      answersMap[answer.question_key] = numberValue;
      break;
    }

    case "boolean":
    case "consent":
    case "terms": {
      // Boolean fields - handle both raw values and direct booleans
      let boolValue = false;

      if (valueJson && typeof valueJson === "object" && "raw" in valueJson) {
        const rawValue = (valueJson as { raw: unknown }).raw;
        if (typeof rawValue === "boolean") {
          boolValue = rawValue;
        }
      } else if (typeof valueJson === "boolean") {
        boolValue = valueJson;
      }

      answersMap[answer.question_key] = boolValue;
      break;
    }

    case "address": {
      // Address fields store value as an object with street, city, state, zip, country, unit
      let addressValue: Record<string, string> | null = null;

      if (valueJson && typeof valueJson === "object") {
        if ("raw" in valueJson && typeof valueJson.raw === "object" && valueJson.raw !== null) {
          // Address stored as { raw: { street, city, ... } }
          addressValue = valueJson.raw as Record<string, string>;
        } else if (
          "street" in valueJson ||
          "city" in valueJson ||
          "state" in valueJson ||
          "zip" in valueJson ||
          "country" in valueJson
        ) {
          // Address stored directly as object
          addressValue = valueJson as Record<string, string>;
        }
      }

      answersMap[answer.question_key] = addressValue || {};
      break;
    }

    case "date":
    case "datetime":
    case "time": {
      // Date/datetime/time fields - handle both raw values and direct date strings/objects
      let dateValue: string | Date | null = null;

      if (valueJson && typeof valueJson === "object" && "raw" in valueJson) {
        const rawValue = (valueJson as { raw: unknown }).raw;
        if (rawValue instanceof Date) {
          dateValue = rawValue;
        } else if (typeof rawValue === "string") {
          dateValue = rawValue;
        } else if (typeof rawValue === "number") {
          // Timestamp
          dateValue = new Date(rawValue);
        }
      } else if (valueJson instanceof Date) {
        dateValue = valueJson;
      } else if (typeof valueJson === "string") {
        dateValue = valueJson;
      } else if (typeof valueJson === "number") {
        // Timestamp
        dateValue = new Date(valueJson);
      }

      // Convert Date objects to appropriate string formats
      if (dateValue instanceof Date) {
        if (fieldType === "date") {
          // For date fields, use YYYY-MM-DD format (local date)
          const year = dateValue.getFullYear();
          const month = String(dateValue.getMonth() + 1).padStart(2, "0");
          const day = String(dateValue.getDate()).padStart(2, "0");
          answersMap[answer.question_key] = `${year}-${month}-${day}`;
        } else if (fieldType === "time") {
          // For time fields, use HH:MM format in local time
          // Reuse logic from format-display-value.ts - getHours/getMinutes return local time
          const hours = String(dateValue.getHours()).padStart(2, "0");
          const minutes = String(dateValue.getMinutes()).padStart(2, "0");
          answersMap[answer.question_key] = `${hours}:${minutes}`;
        } else {
          // For datetime, use ISO string
          answersMap[answer.question_key] = dateValue.toISOString();
        }
      } else if (typeof dateValue === "string" && fieldType === "time") {
        // Handle time strings - if it's an ISO string or datetime string, parse it
        // Otherwise, assume it's already in HH:MM format
        if (dateValue.includes("T") || dateValue.includes(" ")) {
          // It's a datetime string, extract the time part in local time
          try {
            const parsedDate = new Date(dateValue);
            if (!isNaN(parsedDate.getTime())) {
              // Use local time hours and minutes
              const hours = String(parsedDate.getHours()).padStart(2, "0");
              const minutes = String(parsedDate.getMinutes()).padStart(2, "0");
              answersMap[answer.question_key] = `${hours}:${minutes}`;
            } else {
              answersMap[answer.question_key] = dateValue;
            }
          } catch {
            answersMap[answer.question_key] = dateValue;
          }
        } else if (/^\d{2}:\d{2}/.test(dateValue)) {
          // Already in HH:MM format, use as-is
          answersMap[answer.question_key] = dateValue;
        } else {
          answersMap[answer.question_key] = dateValue;
        }
      } else {
        answersMap[answer.question_key] = dateValue || "";
      }
      break;
    }

    default: {
      // Fallback for unknown types or direct values
      if (valueJson && typeof valueJson === "object") {
        if ("text" in valueJson) {
          answersMap[answer.question_key] = ((valueJson as { text: unknown }).text as string) || "";
        } else if ("selected" in valueJson) {
          answersMap[answer.question_key] =
            ((valueJson as { selected: unknown }).selected as string | string[]) || "";
        } else if ("raw" in valueJson) {
          answersMap[answer.question_key] = ((valueJson as { raw: unknown }).raw as unknown) || "";
        } else {
          answersMap[answer.question_key] = valueJson;
        }
      } else {
        answersMap[answer.question_key] = (valueJson as string | null) ?? "";
      }
      break;
    }
  }
};

export default formatAnswer;

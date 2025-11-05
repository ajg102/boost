import { FormField } from "@boost/types";

const normalizeAnswer = (field: FormField, value: any, optionKey?: string | null) => {
  const type = field.type;
  const toArray = (v: any) =>
    (Array.isArray(v) ? v : v == null ? [] : [v]).filter((v) => v != null && v !== "").map(String);

  switch (type) {
    case "text":
    case "textarea": {
      const text = (value ?? "").toString().trim();
      return {
        optionKey: null,
        optionLabel: null,
        valueJson: { text, normalized: text.toLowerCase() },
      };
    }

    case "email": {
      const text = (value ?? "").toString().trim().toLowerCase();
      return {
        optionKey: null,
        optionLabel: null,
        valueJson: { text, normalized: text },
      };
    }

    case "select":
    case "radio": {
      // Handle normalized format: { value: string, other?: string }
      if (value && typeof value === "object" && "value" in value) {
        const normalizedValue = value as { value: string; other?: string };
        // If "Other" option is selected
        if ("other" in normalizedValue && normalizedValue.other !== undefined) {
          return {
            optionKey: null,
            optionLabel: null,
            valueJson: { selected: [], other: normalizedValue.other.toString() },
          };
        }
        // Regular selection
        const key = String((normalizedValue.value ?? "").trim());
        return {
          optionKey: optionKey ?? (key || null),
          optionLabel: optionKey ?? (key || null),
          valueJson: { selected: optionKey ? [optionKey] : key ? [key] : [] },
        };
      }
      // Handle legacy format: { other: string } (without value field)
      if (value && typeof value === "object" && "other" in value) {
        const other = (value as any).other?.toString() ?? "";
        return {
          optionKey: null,
          optionLabel: null,
          valueJson: { selected: [], other },
        };
      }
      // Handle legacy format: string or array
      const key = Array.isArray(value)
        ? String((value[0] ?? "").trim())
        : String((value ?? "").trim());
      return {
        optionKey: optionKey ?? (key || null),
        optionLabel: optionKey ?? (key || null),
        valueJson: { selected: optionKey ? [optionKey] : key ? [key] : [] },
      };
    }

    case "multiselect":
    case "checkbox": {
      const selected = Array.from(new Set(toArray(value))).filter(Boolean);
      return {
        optionKey: null,
        optionLabel: null,
        valueJson: { selected },
      };
    }

    default: {
      return {
        optionKey: null,
        optionLabel: null,
        valueJson: { raw: value },
      };
    }
  }
};
export default normalizeAnswer;

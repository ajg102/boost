import { FormField } from "@boost/types";

const toArray = (v: any) =>
  (Array.isArray(v) ? v : v == null ? [] : [v]).filter((v) => v != null && v !== "").map(String);

const handleOther = (value: any) => {
  if (value && typeof value === "object" && "other" in value) {
    return (value as any).other?.toString() ?? undefined;
  }
  return undefined;
};

const normalizeAnswer = (field: FormField, value: any, optionKey?: string | null) => {
  const type = field.type;

  switch (type) {
    case "text":
    case "textarea":
    case "url":
    case "phone":
    case "email": {
      const text = (value ?? "").toString().trim();
      return {
        optionKey: null,
        optionLabel: null,
        valueJson: { text, normalized: text.toLowerCase() },
      };
    }
    case "address": {
      try {
        let address = value;
        if (typeof value === "string") {
          address = JSON.parse(value);
        }
        return {
          valueJson: {
            street: address.street,
            unit: address.unit,
            city: address.city,
            state: address.state,
            zip: address.zip,
            country: address.country,
          },
        };
      } catch (err) {
        console.error("error parsing address", err);
        return {
          valueJson: { raw: value },
        };
      }
    }

    case "select":
    case "radio": {
      // these options will only ever have other or a selected value
      const other = handleOther(value);
      if (other) {
        return {
          optionKey: null,
          optionLabel: null,
          valueJson: { selected: [], other },
        };
      }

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
      const other = handleOther(value);
      const items = Array.isArray(value) ? value : value?.selected ?? [];
      const selected = Array.from(new Set(toArray(items))).filter(Boolean);
      return {
        optionKey: null,
        optionLabel: null,
        valueJson: { selected, other },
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

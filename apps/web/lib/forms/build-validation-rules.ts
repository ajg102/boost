import type { FormField as DbFormField } from "@boost/types";
import type { ControllerProps, FieldValues } from "react-hook-form";

type Rules = ControllerProps<FieldValues>["rules"];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const US_PHONE_REGEX = /^\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/;

export function buildFieldRules(field: DbFormField): Rules {
  const base: Rules = {};

  if (field.required) {
    base.required = `${field.label} is required`;
  }

  switch (field.type) {
    case "email":
      return {
        ...base,
        pattern: {
          value: EMAIL_REGEX,
          message: "Please enter a valid email address",
        },
      };

    case "url":
      return {
        ...base,
        validate: {
          url: (value: string) => {
            if (!value) return true; // handled by `required`
            try {
              // Allow values without protocol if you like, otherwise enforce https?:
              // new URL(value) will throw if invalid
              // Optionally prepend 'https://' if missing
              const maybeWithProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
              new URL(maybeWithProtocol);
              return true;
            } catch {
              return "Please enter a valid URL";
            }
          },
        },
      };

    case "phone":
      return {
        ...base,
        validate: {
          phone: (value: string) => {
            if (!value) return !field.required || "Phone number is required";
            return US_PHONE_REGEX.test(value) || "Please enter a valid phone number";
          },
        },
      };

    case "integer":
      return {
        ...base,
        validate: {
          integer: (value: unknown) => {
            if (value === undefined || value === null || value === "") {
              return !field.required || true;
            }
            const n = Number(value);
            if (!Number.isInteger(n)) return "Must be a whole number";
            if (field.min != undefined && n < field.min) {
              return `Must be at least ${field.min}`;
            }
            if (field.max != undefined && n > field.max) {
              return `Must be at most ${field.max}`;
            }
            return true;
          },
        },
      };

    case "decimal":
    case "currency":
      return {
        ...base,
        validate: {
          number: (value: unknown) => {
            if (value === undefined || value === null || value === "") {
              return !field.required || true;
            }
            const n = Number(value);
            if (Number.isNaN(n)) return "Must be a number";
            if (field.min != undefined && n < field.min) {
              return `Must be at least ${field.min}`;
            }
            if (field.max != undefined && n > field.max) {
              return `Must be at most ${field.max}`;
            }
            return true;
          },
        },
      };

    case "slider":
    case "rating":
      return {
        ...base,
        validate: {
          inRange: (value: unknown) => {
            if (value === undefined || value === null || value === "") {
              return !field.required || true;
            }
            const n = Number(value);
            if (Number.isNaN(n)) return "Must be a number";
            if (field.min != undefined && n < field.min) {
              return `Must be at least ${field.min}`;
            }
            if (field.max != undefined && n > field.max) {
              return `Must be at most ${field.max}`;
            }
            return true;
          },
        },
      };

    // For address, you already make each sub-field required. You can add
    // more sophisticated cross-field validation later if needed.
    case "address":
      return base;

    default:
      return base;
  }
}

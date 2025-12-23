import type { FormField as DbFormField } from "@boost/types";
import type { ControllerProps, FieldValues, UseFormReturn } from "react-hook-form";

type Rules = ControllerProps<FieldValues>["rules"];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const US_PHONE_REGEX = /^\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/;
const OTHER_VALUE = "__OTHER__";

export function buildFieldRules(field: DbFormField, form: UseFormReturn<FieldValues>): Rules {
  const rules: Rules = {};
  const requiredMessage = `${field.label} is required`;

  const addRequired = () => {
    if (field.required) {
      rules.required = requiredMessage;
    }
  };

  const addValidate = (name: string, fn: (value: unknown) => true | string) => {
    rules.validate = {
      ...(rules.validate || {}),
      [name]: fn,
    };
  };

  switch (field.type) {
    // -------- string-ish fields --------
    case "text":
      addRequired();
      return rules;

    case "email":
      addRequired();
      rules.pattern = {
        value: EMAIL_REGEX,
        message: "Please enter a valid email address",
      };
      return rules;

    case "url":
      addRequired();
      addValidate("url", (value) => {
        const val = (value ?? "").toString().trim();
        if (!val) return true; // required handles empties

        try {
          const maybeWithProtocol = /^https?:\/\//i.test(val) ? val : `https://${val}`;
          new URL(maybeWithProtocol);
          return true;
        } catch {
          return "Please enter a valid URL";
        }
      });
      return rules;

    case "phone":
      addRequired();
      addValidate("phone", (value) => {
        const val = (value ?? "").toString().trim();
        if (!val) return true; // required handles empties
        return US_PHONE_REGEX.test(val) || "Please enter a valid phone number";
      });
      return rules;

    case "textarea":
      addRequired();
      return rules;

    // -------- select / radio (single choice) + Other --------
    case "select":
    case "radio": {
      // When enable_other is ON, we need to consider both:
      // - main value (field.question_key), which may be OTHER_VALUE
      // - text value (field.question_key + "_other")
      if (field.enable_other) {
        addValidate("selectOrOther", (value) => {
          const v = (value ?? "") as string;
          const otherKey = `${field.question_key}_other`;
          const otherValue = (form.getValues(otherKey) ?? "") as string;
          const hasOther = otherValue.trim().length > 0;

          // Nothing selected
          if (!v) {
            if (field.required && !hasOther) {
              // Required and neither a choice nor other text
              return requiredMessage;
            }
            // Not required OR they typed other text without selecting "other"
            return true;
          }

          // If they chose OTHER_VALUE, require text
          if (v === OTHER_VALUE && !hasOther) {
            return `Please specify a value for "${field.label}"`;
          }

          return true;
        });
      } else {
        // Simple select/radio without OTHER_VALUE
        addRequired();
      }
      return rules;
    }

    // -------- multiselect / checkbox + Other --------
    case "multiselect":
    case "checkbox": {
      // Note: for arrays, RHF's `required` is not reliable ( [] is truthy ),
      // so we always do our own required logic here.
      addValidate("multiOrOther", (value) => {
        const selected = Array.isArray(value) ? value : [];
        const otherKey = `${field.question_key}_other`;
        const otherValue = (form.getValues(otherKey) ?? "") as string;
        const hasSelected = selected.length > 0;
        const hasOther = otherValue.trim().length > 0;

        // If not required:
        // - no selection & no other -> fine
        // - any selection or other text -> fine
        if (!field.required) {
          return true;
        }

        // Required: at least one option OR other text
        if (!hasSelected && !hasOther) {
          return `Please select at least one option or specify another answer for "${field.label}"`;
        }

        return true;
      });

      return rules;
    }

    // -------- numeric-ish fields --------
    case "integer":
      addRequired();
      addValidate("integer", (value) => {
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
      });
      return rules;

    case "decimal":
    case "currency":
      addRequired();
      addValidate("number", (value) => {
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
      });
      return rules;

    // -------- slider / rating --------
    case "slider":
    case "rating":
      addRequired();
      addValidate("inRange", (value) => {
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
      });
      return rules;

    // -------- address / boolean / consent / etc. --------
    // Address uses sub-field `required` rules, so we don't add extra here.
    case "address":
      return rules;

    default:
      // Fallback: just required if flagged
      addRequired();
      return rules;
  }
}

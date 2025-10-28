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

    case "select":
    case "radio": {
      // Single select - return single value, not array
      if (valueJson && typeof valueJson === "object" && "selected" in valueJson) {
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
        answersMap[answer.question_key] = Array.isArray(selected) ? (selected as string[]) : [];
      } else {
        answersMap[answer.question_key] = [];
      }
      break;
    }

    case "number": {
      // Number fields - handle both raw values and direct numbers
      let numberValue: number | string = "";

      if (valueJson && typeof valueJson === "object" && "raw" in valueJson) {
        const rawValue = (valueJson as { raw: unknown }).raw;
        if (typeof rawValue === "number") {
          numberValue = rawValue;
        }
      } else if (typeof valueJson === "number") {
        numberValue = valueJson;
      }

      answersMap[answer.question_key] = numberValue;
      break;
    }

    case "boolean": {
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

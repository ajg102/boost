import type { FormAnswer } from "@boost/types";

const formatAnswer = (
  answer: Pick<FormAnswer, "value_json" | "field_type" | "question_key" | "option_key">,
  answersMap: Record<string, unknown>
) => {
  const valueJson = answer.value_json as Record<string, unknown> | null;
  const fieldType = answer.field_type as string;

  // Marshall data based on field type
  switch (fieldType) {
    case "text":
    case "textarea":
    case "email":
      // Text fields store value in text property
      answersMap[answer.question_key] = (valueJson?.text as string) || "";
      break;

    case "select":
    case "radio":
      // Single select - return single value, not array
      if (valueJson?.selected && Array.isArray(valueJson.selected)) {
        answersMap[answer.question_key] = (valueJson.selected[0] as string) || "";
      } else if (answer.option_key) {
        answersMap[answer.question_key] = answer.option_key;
      } else {
        answersMap[answer.question_key] = "";
      }
      break;

    case "checkbox":
    case "multiselect":
      // Multi-select - return array
      if (valueJson?.selected && Array.isArray(valueJson.selected)) {
        answersMap[answer.question_key] = valueJson.selected as string[];
      } else {
        answersMap[answer.question_key] = [];
      }
      break;

    case "number":
      // Number fields
      const rawValue = valueJson?.raw;
      const directValue = valueJson;
      answersMap[answer.question_key] =
        typeof rawValue === "number"
          ? rawValue
          : typeof directValue === "number"
          ? directValue
          : "";
      break;

    case "boolean":
      // Boolean fields
      const boolValue = valueJson?.raw;
      answersMap[answer.question_key] = typeof boolValue === "boolean" ? boolValue : false;
      break;

    default:
      // Fallback for unknown types or direct values
      if (valueJson && typeof valueJson === "object") {
        if ("text" in valueJson) {
          answersMap[answer.question_key] = (valueJson.text as string) || "";
        } else if ("selected" in valueJson) {
          answersMap[answer.question_key] = (valueJson.selected as string | string[]) || "";
        } else if ("raw" in valueJson) {
          answersMap[answer.question_key] = (valueJson.raw as unknown) || "";
        } else {
          answersMap[answer.question_key] = valueJson;
        }
      } else {
        answersMap[answer.question_key] = (valueJson as string | null) ?? "";
      }
      break;
  }
};

export default formatAnswer;

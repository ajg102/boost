import type { FieldDescriptor } from "./types";

/**
 * HubSpot field type mapping to standard data types
 * Maps HubSpot's fieldType and type to our standardized data types
 */
export function mapHubspotFieldType(hubspotField: {
  type: string;
  fieldType: string;
  name: string;
  options?: any[];
}): FieldDescriptor["dataType"] {
  const { type, fieldType, name, options } = hubspotField;

  // Special handling for known field names
  if (name === "email") {
    return "email";
  }
  if (fieldType === "phonenumber" || name.includes("phone")) {
    return "phone";
  }
  if (fieldType === "date" || fieldType === "datetime") {
    return type === "datetime" ? "datetime" : "date";
  }
  if (fieldType === "booleancheckbox" || type === "bool") {
    return "boolean";
  }
  if (fieldType === "select" || fieldType === "radio" || options?.length) {
    return "enum";
  }
  if (fieldType === "checkbox" && options?.length) {
    return "multi_enum";
  }
  if (type === "number" || fieldType === "number") {
    return "number";
  }
  if (name.includes("url") || name.includes("website")) {
    return "url";
  }
  if (type === "json" || fieldType === "json") {
    return "json";
  }

  // Default to string for text fields
  return "string";
}

/**
 * Provider-specific required fields that should be enforced
 * even if not explicitly marked as required in the API
 */
export const PROVIDER_REQUIRED_FIELDS: Record<string, Record<string, string[]>> = {
  hubspot: {
    contacts: ["email"], // Email is required for HubSpot contacts
    companies: [], // Add company-specific required fields here
  },
  monday: {
    // Add Monday-specific required fields here
  },
};

/**
 * Checks if a field should be treated as required based on provider rules
 */
export function isFieldRequired(
  providerKey: string,
  targetId: string,
  fieldId: string,
  apiRequired: boolean
): boolean {
  // If API says it's required, it's required
  if (apiRequired) {
    return true;
  }

  // Check provider-specific required fields
  const providerRequired = PROVIDER_REQUIRED_FIELDS[providerKey];
  if (!providerRequired) {
    return false;
  }

  // Extract target type from targetId (e.g., "hubspot:contacts" -> "contacts")
  const targetType = targetId.split(":")[1];
  const requiredFields = providerRequired[targetType] || [];

  return requiredFields.includes(fieldId);
}

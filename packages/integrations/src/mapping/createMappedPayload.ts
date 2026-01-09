import { Integration } from "@boost/types";
import { buildIntegrationData } from "./buildIntegrationData";
import { MappingType } from "../integrations.zod";
import Handlebars from "handlebars";

/**
 * Get a nested value from an object using a dot-notation path.
 * 
 * @param obj - The object to traverse
 * @param path - Dot-notation path (e.g., "user.firstName", "answers.email", "meta.submittedAt")
 * @returns The value at the path, or undefined if not found
 */
function getNestedValue(obj: any, path: string): unknown {
    const keys = path.split(".");
    let current = obj;

    for (const key of keys) {
        if (current === null || current === undefined) {
            return undefined;
        }
        current = current[key];
    }

    return current;
}

// TODO ensure that the type that is assigned in the payload is the same as the target field data type
export async function createMappedPayload(
    integrationData: ReturnType<typeof buildIntegrationData>,
    integration: Integration
) {

    let payload: Record<string, unknown> = {};

    for (const mapping of integration.mappings as MappingType[]) {

        if (mapping.valueSource.type === "form_field") {
            payload[mapping.sourceFieldKey] = getNestedValue(integrationData, mapping.valueSource.key);
        } else if (mapping.valueSource.type === "static") {
            payload[mapping.sourceFieldKey] = mapping.valueSource.value;
        } else if (mapping.valueSource.type === "template") {
            const template = Handlebars.compile(mapping.valueSource.template);
            // Pass the entire integrationData object so templates can access all fields
            payload[mapping.sourceFieldKey] = template(integrationData);
        }
    }

    return payload;
}
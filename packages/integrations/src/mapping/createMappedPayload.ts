import { Integration } from "@boost/types";
import { buildIntegrationData } from "./buildIntegrationData";
import { MappingType } from "../integrations.zod";
import Handlebars from "handlebars";


export async function createMappedPayload(
    integrationData: ReturnType<typeof buildIntegrationData>,
    integration: Integration
){

    let payload: Record<string, unknown> = {};

    for (const mapping of integration.mappings as MappingType[]) {

        if (mapping.valueSource.type === "form_field") {
            payload[mapping.sourceFieldKey]  = integrationData.answers[mapping.valueSource.key];
        } else if (mapping.valueSource.type === "static") {
            payload[mapping.sourceFieldKey] = mapping.valueSource.value;
        } else if (mapping.valueSource.type === "template") {
            const template = Handlebars.compile(mapping.valueSource.template);
            payload[mapping.sourceFieldKey] = template(integrationData.answers);
        }
    }

    return payload;
}
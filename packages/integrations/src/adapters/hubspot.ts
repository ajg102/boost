import getValidAccessToken from "../getValidAccessToken";
import { isFieldRequired, mapHubspotFieldType } from "./type-mappers";
import { FieldDescriptor, ProviderMetadataAdapter } from "./types";

export const hubspotMetadataAdapter: ProviderMetadataAdapter = {
  async listTargets() {
    return [
      {
        id: "hubspot:contacts",
        providerKey: "hubspot",
        label: "Contacts",
        kind: "object",
        config: { objectType: "contacts" },
      },
      {
        id: "hubspot:companies",
        providerKey: "hubspot",
        label: "Companies",
        kind: "object",
        config: { objectType: "companies" },
      },
    ];
  },

  async listFields({ connection, target }) {
    const { objectType } = target.config; // e.g. 'contacts'
    const token = await getValidAccessToken(connection);

    const res = await fetch(`https://api.hubapi.com/crm/v3/properties/${objectType}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const json = await res.json();

    return json.results
      .filter((p: any) => !p.hidden && p.formField) // Only include visible, form-usable fields
      .map((p: any): FieldDescriptor => {
        const fieldId = p.name;
        const apiRequired = !!p.required;
        const enforcedRequired = isFieldRequired("hubspot", target.id, fieldId, apiRequired);

        return {
          id: fieldId, // e.g. 'firstname'
          label: p.label ?? p.name, // "First name"
          dataType: mapHubspotFieldType({
            type: p.type,
            fieldType: p.fieldType,
            name: p.name,
            options: p.options,
          }),
          required: enforcedRequired,
          options: p.options?.map((o: any) => ({
            value: o.value,
            label: o.label ?? o.value,
          })),
        };
      });
  },
};

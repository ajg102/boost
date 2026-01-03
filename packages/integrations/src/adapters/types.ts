import { DecryptedTenantCrmConfig } from "@boost/db";

export type ProviderKey = "hubspot" | "monday";

export interface TargetDescriptor {
  id: string;
  providerKey: ProviderKey;
  label: string;
  kind: "object" | "board" | "list" | "custom";
  config: Record<string, any>; // boardId, objectApiName, pipelineId, etc.
}

// A field/property/column that we can map into
export interface FieldDescriptor {
  id: string;
  label: string;
  dataType:
    | "string"
    | "number"
    | "boolean"
    | "date"
    | "datetime"
    | "email"
    | "phone"
    | "enum"
    | "multi_enum"
    | "json"
    | "url";
  required: boolean;
  options?: { value: string; label: string }[]; // picklist/status options
}

export interface ProviderMetadataAdapter {
  listTargets(args: { connection: DecryptedTenantCrmConfig }): Promise<TargetDescriptor[]>;

  listFields(args: {
    connection: DecryptedTenantCrmConfig;
    target: TargetDescriptor;
  }): Promise<FieldDescriptor[]>;
}

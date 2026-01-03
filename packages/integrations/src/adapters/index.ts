import { hubspotMetadataAdapter } from "./hubspot";
import { mondayMetadataAdapter } from "./monday";
import { ProviderMetadataAdapter } from "./types";

export function getMetadataAdapter(providerKey: string): ProviderMetadataAdapter {
  switch (providerKey.toLowerCase()) {
    case "hubspot":
      return hubspotMetadataAdapter;
    case "monday":
      return mondayMetadataAdapter;
    default:
      throw new Error(`Unsupported provider key: ${providerKey}`);
  }
}

import { DecryptedTenantCrmConfig } from "@boost/db";
import HubspotClient from "./hubspot";
import MondayClient from "./monday";

const getClientMethod = (connection: DecryptedTenantCrmConfig, targetId: string) => {
  const [providerKey, targetType, entityId] = targetId.split(":");
  if (!providerKey || providerKey !== connection.provider_name.toLowerCase()) {
    throw new Error(`Unsupported target ID: ${targetId}`);
  }

  switch (connection.provider_name.toLowerCase()) {
    case "hubspot":
      const hubspotClient = new HubspotClient(connection);
      switch (targetType) {
        case "contacts":
          return hubspotClient.createContact.bind(hubspotClient);
        default:
          throw new Error(`Unsupported target type: ${targetType}`);
      }
    case "monday":
      const mondayClient = new MondayClient(connection, entityId);
      switch (targetType) {
        case "board":
          return mondayClient.createItem.bind(mondayClient);
        default:
          throw new Error(`Unsupported target type: ${targetType}`);
      }
    default:
      throw new Error(`Unsupported provider key: ${connection.provider_name}`);
  }
};

export default getClientMethod;

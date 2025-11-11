import { appEnvSchema } from "@boost/config/web";
import { CredentialsMethod, OpenFgaClient } from "@openfga/sdk";

let _client: OpenFgaClient | undefined;
let _modelId: string | undefined;

/**
 * Lazy-init OpenFGA client
 */
export function getFgaClient() {
  if (_client) return _client;

  _client = new OpenFgaClient({
    apiUrl: appEnvSchema.OPENFGA_API_URL,
    credentials: appEnvSchema.OPENFGA_AUTH_TOKEN
      ? {
          method: CredentialsMethod.ApiToken,
          config: {
            token: appEnvSchema.OPENFGA_AUTH_TOKEN,
          },
        }
      : undefined,
  });

  return _client;
}

/**
 * Resolve and memoize the latest authorization model id.
 * If you roll models, restart the process or expose a manual invalidation.
 */
export async function getAuthorizationModelId(): Promise<string> {
  if (_modelId) return _modelId;

  const client = getFgaClient();
  const store = await client.listStores({ name: appEnvSchema.OPENFGA_STORE_ID });
  if (!store?.stores?.[0]?.id) {
    throw new Error("OpenFGA: store not found");
  }
  const storeId = store.stores[0].id;
  client.storeId = storeId;
  const { authorization_model } = await client.readLatestAuthorizationModel();
  if (!authorization_model?.id) {
    throw new Error("OpenFGA: no latest authorization model found");
  }
  _modelId = authorization_model.id;
  return _modelId;
}

/** Allow manual cache busting if you publish a new model at runtime. */
export function clearAuthorizationModelCache() {
  _modelId = undefined;
}

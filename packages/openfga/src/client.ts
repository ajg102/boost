import { appEnvSchema } from "@boost/config/web";
import { CredentialsMethod, OpenFgaClient } from "@openfga/sdk";

let _client: OpenFgaClient | undefined;
let _modelId: string | undefined;

/**
 * Get a memoized OpenFgaClient, creating and configuring it from environment values on first call.
 *
 * @returns The memoized OpenFgaClient instance
 */
export function getFgaClient() {
  if (_client) return _client;

  _client = new OpenFgaClient({
    apiUrl: appEnvSchema.OPENFGA_API_URL,
    storeId: appEnvSchema.OPENFGA_STORE_ID,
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
 * Resolve and memoize the latest OpenFGA authorization model ID.
 *
 * Memoizes the resolved model ID so subsequent calls return the cached value; the cache must be cleared to observe newly published models.
 *
 * @returns The authorization model ID.
 * @throws Error if no latest authorization model ID can be found.
 */
export async function getAuthorizationModelId(): Promise<string> {
  if (_modelId) return _modelId;

  const client = getFgaClient();
  const { authorization_model } = await client.readLatestAuthorizationModel();
  if (!authorization_model?.id) {
    throw new Error("OpenFGA: no latest authorization model found");
  }
  _modelId = authorization_model.id;
  return _modelId;
}

/**
 * Clears the cached authorization model ID so the next lookup fetches the latest model.
 *
 * Use this when a new authorization model has been published at runtime to force resolution of the current model ID.
 */
export function clearAuthorizationModelCache() {
  _modelId = undefined;
}
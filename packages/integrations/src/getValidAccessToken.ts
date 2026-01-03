import { DecryptedTenantCrmConfig } from "@boost/db";
import refreshAccessToken from "./refreshAccessToken";

const refreshLocks = new Map<string, Promise<string>>();

const getValidAccessToken = async (connection: DecryptedTenantCrmConfig): Promise<string> => {
  const { expires_at, access_token } = connection;
  if (!access_token) {
    throw new Error("No access token found");
  }

  // Refresh token if it expires within 5 minutes
  const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);
  if (expires_at && expires_at < fiveMinutesFromNow) {
    const existingLock = refreshLocks.get(connection.id);
    if (existingLock) {
      return existingLock;
    }
    const newAccessTokenPromise = refreshAccessToken(connection).finally(() => {
      refreshLocks.delete(connection.id);
    });
    refreshLocks.set(connection.id, newAccessTokenPromise);
    return newAccessTokenPromise;
  }
  return access_token;
};

export default getValidAccessToken;

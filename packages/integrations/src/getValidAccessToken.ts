import { DecryptedTenantCrmConfig } from "@boost/db";
import refreshAccessToken from "./refreshAccessToken";

const getValidAccessToken = async (connection: DecryptedTenantCrmConfig): Promise<string> => {
  const { expires_at, access_token } = connection;
  if (!access_token) {
    throw new Error("No access token found");
  }
  // TODO: fix race conditions and parallel requests
  // Refresh token if it expires within 5 minutes
  const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);
  if (expires_at && expires_at < fiveMinutesFromNow) {
    const newAccessToken = await refreshAccessToken(connection);
    return newAccessToken;
  }
  return access_token;
};

export default getValidAccessToken;

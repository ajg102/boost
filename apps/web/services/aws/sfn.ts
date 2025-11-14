import { SFNClient } from "@aws-sdk/client-sfn";
import { fromIni } from "@aws-sdk/credential-provider-ini";
import { RETRY_MODES } from "@smithy/util-retry";

let sfnClient: SFNClient | null = null;

/**
 * Provide a singleton AWS Step Functions (SFN) client.
 *
 * @returns The initialized `SFNClient` instance configured with the region from `AWS_REGION` (or `"us-east-1"` if unset), adaptive retry mode, a maximum of 3 attempts, and credentials loaded from the `AWS_PROFILE` INI profile when that environment variable is set.
 */
export function getSfnClient() {
  if (!sfnClient) {
    sfnClient = new SFNClient({
      region: process.env.AWS_REGION || "us-east-1",
      retryMode: RETRY_MODES.ADAPTIVE,
      maxAttempts: 3,
      ...(process.env.AWS_PROFILE
        ? { credentials: fromIni({ profile: process.env.AWS_PROFILE }) }
        : {}),
    });
  }
  return sfnClient;
}
import { SFNClient } from "@aws-sdk/client-sfn";
import { fromIni } from "@aws-sdk/credential-provider-ini";
import { RETRY_MODES } from "@smithy/util-retry";

let sfnClient: SFNClient | null = null;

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

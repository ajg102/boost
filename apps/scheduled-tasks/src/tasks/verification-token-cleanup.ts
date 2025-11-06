import { knex } from "@boost/db";
import { logger } from "@boost/logger";
import { PublishCommand, SNSClient } from "@aws-sdk/client-sns";
import { getSnsConfig } from "../lib/config";

export async function runVerificationTokenCleanupTask() {
  const config = getSnsConfig();
  const db = knex();
  const sns = new SNSClient({ region: config.region });

  const deleted = await db("verification_token")
    .where("expires", "<", db.fn.now())
    .delete()
    .returning("token");

  const deletedCount = Array.isArray(deleted) ? deleted.length : Number(deleted) || 0;
  const message = `Verification token cleanup completed. Removed ${deletedCount} expired token(s).`;

  await sns.send(
    new PublishCommand({
      TopicArn: config.snsTopicArn,
      Subject: "Verification token cleanup",
      Message: message,
    })
  );

  logger.info({ message: "Expired verification tokens removed", deletedCount });

  return { ok: true, deletedCount } as const;
}

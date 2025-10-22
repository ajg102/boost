import { DeleteMessageBatchCommand, ReceiveMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import { logger } from "@boost/logger";
import type { SQSEvent, SQSRecord } from "aws-lambda";
import { handler as lambdaHandler } from "./index";

const region = process.env.AWS_REGION || "us-east-1";
const isLocal = process.env.USE_LOCALSTACK === "1";
const endpoint = isLocal ? process.env.AWS_ENDPOINT_URL : undefined;
const QUEUE_URL = process.env.EVENTS_QUEUE_URL || "http://localhost:4566/000000000000/events-dev";

const sqs = new SQSClient({
  region,
  endpoint,
  credentials: isLocal ? { accessKeyId: "test", secretAccessKey: "test" } : undefined,
});

function toSQSEvent(messages: any[]): SQSEvent {
  const Records: SQSRecord[] = messages.map((m: any) => ({
    messageId: m.MessageId!,
    receiptHandle: m.ReceiptHandle!,
    body: m.Body || "{}",
    messageAttributes: {},
    md5OfBody: m.MD5OfBody || "",
    awsRegion: region,
    eventSource: "aws:sqs",
    eventSourceARN: "local",
    attributes: {
      ApproximateReceiveCount: m.Attributes?.ApproximateReceiveCount || 0,
      SentTimestamp: m.Attributes?.SentTimestamp || 0,
      SenderId: m.Attributes?.SenderId || "",
      ApproximateFirstReceiveTimestamp: m.Attributes?.ApproximateFirstReceiveTimestamp || 0,
    },
  }));
  return { Records } as SQSEvent;
}

async function loop() {
  logger.info({ queueUrl: QUEUE_URL, message: "Starting SQS polling" });
  while (true) {
    const res = await sqs.send(
      new ReceiveMessageCommand({
        QueueUrl: QUEUE_URL,
        MaxNumberOfMessages: 10,
        WaitTimeSeconds: 10,
      })
    );
    const msgs = res.Messages || [];
    logger.debug({ messagesCount: msgs.length, message: "Received SQS messages" });
    if (!msgs.length) continue;

    try {
      await lambdaHandler(toSQSEvent(msgs));
      await sqs.send(
        new DeleteMessageBatchCommand({
          QueueUrl: QUEUE_URL,
          Entries: msgs.map((m) => ({ Id: m.MessageId!, ReceiptHandle: m.ReceiptHandle! })),
        })
      );
      logger.info({ processedCount: msgs.length, message: "Processed SQS messages" });
    } catch (err) {
      logger.error({ error: err, message: "Error processing SQS messages" });
    }
  }
}

loop().catch((e) => {
  console.error(e);
  process.exit(1);
});

import { SQSEvent } from "aws-lambda";
import { handler } from "./index";

const body = JSON.stringify({
  eventType: "form.submitted",
  formSubmissionId: "921bf169-b8e5-4007-80c2-464ab0799b93",
});

const payload: SQSEvent = {
  Records: [
    {
      messageId: "123",
      receiptHandle: "123",
      body,
      messageAttributes: {},
      eventSource: "aws:sqs",
      eventSourceARN: "arn:aws:sqs:us-east-1:123456789012:test-queue",
    },
  ],
} as SQSEvent;

handler(payload)
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });

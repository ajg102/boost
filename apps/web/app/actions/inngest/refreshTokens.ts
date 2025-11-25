"use server";

import { getSubscriptionToken } from "@inngest/realtime";
import { auth } from "auth";
import { AppError } from "models/error";
import { statusTopic } from "services/inngest/channel-helpers/status-topic";
import { httpRequestChannel } from "services/inngest/channels/http-request-channel";
import { inngest } from "services/inngest/client";

export async function getHttpRequestToken() {
  const session = await auth();
  if (!session) {
    throw AppError.unauthorized();
  }
  const token = await getSubscriptionToken(inngest, {
    channel: httpRequestChannel(),
    topics: [statusTopic.name],
  });

  return token;
}

export async function getMondayRequestToken() {
  const session = await auth();
  if (!session) {
    throw AppError.unauthorized();
  }
  const token = await getSubscriptionToken(inngest, {
    channel: httpRequestChannel(),
    topics: [statusTopic.name],
  });

  return token;
}

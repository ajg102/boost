import { channel } from "@inngest/realtime";
import { statusTopic } from "../channel-helpers/status-topic";

export const HTTP_REQUEST_CHANNEL_NAME = "http-request";

export const httpRequestChannel = channel(HTTP_REQUEST_CHANNEL_NAME).addTopic(statusTopic);

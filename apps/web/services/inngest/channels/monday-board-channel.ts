import { channel } from "@inngest/realtime";
import { statusTopic } from "../channel-helpers/status-topic";

export const MONDAY_BOARD_CHANNEL_NAME = "monday-board";

export const mondayBoardChannel = channel(MONDAY_BOARD_CHANNEL_NAME).addTopic(statusTopic);

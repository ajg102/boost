import { topic } from "@inngest/realtime";

type Status = "loading" | "success" | "error";

export const statusTopic = topic("status").type<{
  nodeId: string;
  status: Status;
}>();

import type { Realtime } from "@inngest/realtime";
import { useInngestSubscription } from "@inngest/realtime/hooks";
import { useEffect, useState } from "react";
import type { NodeStatus } from "./node-status-indicator";

const filterMessages = (
  message: Realtime.Message,
  nodeId: string,
  topic: string,
  channel: string
) => {
  return (
    message.kind === "data" &&
    message.topic === topic &&
    message.data.nodeId === nodeId &&
    message.channel === channel
  );
};

interface UseNodeStatusOptions {
  nodeId: string;
  channel: string;
  topic: string;
  refreshToken: () => Promise<Realtime.Subscribe.Token>;
}

export function useNodeStatus(options: UseNodeStatusOptions) {
  const { nodeId, channel, topic, refreshToken } = options;
  const [status, setStatus] = useState<NodeStatus>("initial");

  const { data } = useInngestSubscription({
    enabled: true,
    refreshToken,
  });

  useEffect(() => {
    if (!data?.length) return;

    const latestMessage = data
      .filter((message) => filterMessages(message, nodeId, topic, channel))
      .pop();
    if (latestMessage && latestMessage.data.status) {
      setStatus(latestMessage.data.status);
    }
  }, [data, nodeId, topic, channel]);

  return status;
}

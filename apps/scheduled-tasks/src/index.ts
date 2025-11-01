import { logger } from "@boost/logger";

export type ScheduledTaskName =
  | "PLAN_EXPIRATION"
  | "WEEKLY_ACTIVITY_SUMMARY"
  | "VERIFICATION_TOKEN_CLEANUP";

export interface ScheduledTaskEvent {
  task: ScheduledTaskName;
}

export type ScheduledTaskHandler = () => Promise<unknown>;

const handlerLoaders: Record<ScheduledTaskName, () => Promise<ScheduledTaskHandler>> = {
  PLAN_EXPIRATION: async () =>
    (await import("./tasks/plan-expiration"))
      .runPlanExpirationTask,
  WEEKLY_ACTIVITY_SUMMARY: async () =>
    (await import("./tasks/weekly-activity-summary"))
      .runWeeklyActivitySummaryTask,
  VERIFICATION_TOKEN_CLEANUP: async () =>
    (await import("./tasks/verification-token-cleanup"))
      .runVerificationTokenCleanupTask,
};

export const handler = async (event: ScheduledTaskEvent) => {
  if (!event || typeof event.task !== "string") {
    logger.error({ message: "Scheduled task invoked without a task identifier", event });
    throw new Error("Missing scheduled task identifier");
  }

  const taskName = event.task as ScheduledTaskName;
  const loadHandler = handlerLoaders[taskName];

  if (!loadHandler) {
    logger.error({ message: "Received unknown scheduled task", taskName });
    throw new Error(`Unknown scheduled task: ${taskName}`);
  }

  logger.info({ message: "Executing scheduled task", taskName });
  const taskHandler = await loadHandler();
  const result = await taskHandler();
  logger.info({ message: "Scheduled task completed", taskName });

  return result;
};

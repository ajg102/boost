import { knex, MetricsEvent } from "@boost/db";
import { parseSanitizedJson } from "./sanitization-utils";

const emitMetric = async (event: Omit<MetricsEvent, "id">) => {
  const db = knex();
  try {
    const parsedProps = parseSanitizedJson(event.props, "props");
    const sanitizedEvent = {
      ...event,
      props: parsedProps,
    };
    await db("metrics_event").insert(sanitizedEvent);
  } catch (error) {
    // If anything else fails, log it but don't throw - metrics shouldn't break the app
    console.error("Failed to emit metric:", error);
  }
};

export default emitMetric;

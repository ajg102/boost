import { knex, MetricsEvent } from "@boost/db";
import { removePII } from "@coffeeandfun/remove-pii";
import { repairSanitizedJson } from "./sanitization-utils";

const emitMetric = async (event: Omit<MetricsEvent, "id">) => {
  const db = knex();
  try {
    const sanitizedProps = removePII(JSON.stringify(event.props));
    let parsedProps;
    try {
      parsedProps = JSON.parse(sanitizedProps);
    } catch (parseError) {
      // If removePII returns invalid JSON, try to repair it
      try {
        const repairedJson = repairSanitizedJson(sanitizedProps);
        parsedProps = JSON.parse(repairedJson);
      } catch (repairError) {
        // If repair also fails, fall back to an empty object
        // Log the error for debugging
        console.error("Failed to parse sanitized props JSON:", parseError);
        console.error("Failed to repair sanitized props JSON:", repairError);
        console.error("Sanitized props string:", sanitizedProps);
        parsedProps = {};
      }
    }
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

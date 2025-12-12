import { knex, MetricsEvent } from "@boost/db";
import { removePII } from "@coffeeandfun/remove-pii";

/**
 * Attempts to repair JSON that has been broken by removePII replacing values
 * with unquoted replacement strings like [zip code removed].
 *
 * This function tries to quote unquoted replacement patterns to make them valid JSON strings.
 */
function repairSanitizedJson(jsonString: string): string {
  // Pattern to match unquoted replacement strings like [zip code removed], [email removed], etc.
  // This matches text in square brackets that appears where a JSON value should be
  // We look for patterns like :[text removed] or ,[text removed] to ensure we're matching values, not keys
  const unquotedReplacementPattern = /([:,]\s*)(\[[^\]]*removed[^\]]*\])/g;

  // Replace unquoted replacement patterns with properly quoted JSON strings
  // Common patterns: [zip code removed], [email removed], [phone removed], etc.
  return jsonString.replace(unquotedReplacementPattern, (match, prefix, replacement) => {
    // Quote the replacement string
    return prefix + JSON.stringify(replacement);
  });
}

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

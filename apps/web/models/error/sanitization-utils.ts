import removePII from "@coffeeandfun/remove-pii";

/**
 * Attempts to repair JSON that has been broken by removePII replacing values
 * with unquoted replacement strings like [zip code removed].
 *
 * This function tries to quote unquoted replacement patterns to make them valid JSON strings.
 */
export function repairSanitizedJson(jsonString: string): string {
  // Pattern to match unquoted replacement strings like [zip code removed], [email removed], etc.
  // This matches text in square brackets that appears where a JSON value should be
  // We look for patterns at the start, after : or ,, or inside arrays
  const unquotedReplacementPattern = /(^|[:,\[])\s*(\[[^\]]*removed[^\]]*\])/g;

  // Replace unquoted replacement patterns with properly quoted JSON strings
  // Common patterns: [zip code removed], [email removed], [phone removed], etc.
  return jsonString.replace(unquotedReplacementPattern, (match, prefix, replacement) => {
    // Determine if we need to restore spacing (only for : or , cases)
    const needsSpace = prefix === ":" || prefix === ",";
    // Quote the replacement string and preserve the prefix
    return prefix + (needsSpace ? " " : "") + JSON.stringify(replacement);
  });
}

/**
 * Sanitizes an object using removePII and parses it as JSON, with fallback repair logic.
 * Attempts to parse the sanitized JSON, and if that fails, tries to repair it before parsing.
 * If repair also fails, returns an empty object and logs errors for debugging.
 *
 * @param obj - The object to sanitize and parse
 * @param context - Optional context string for error logging (e.g., "props", "params")
 * @returns The parsed sanitized object, or an empty object if parsing fails
 */
export function parseSanitizedJson(
  obj: unknown,
  context: string = "JSON"
): Record<string, unknown> {
  try {
    const sanitized = removePII(JSON.stringify(obj));
    return JSON.parse(sanitized);
  } catch (parseError) {
    // If removePII returns invalid JSON, try to repair it
    try {
      const sanitized = removePII(JSON.stringify(obj));
      const repairedJson = repairSanitizedJson(sanitized);
      return JSON.parse(repairedJson);
    } catch (repairError) {
      // If repair also fails, fall back to empty object
      // Log the error for debugging
      console.error(`Failed to parse sanitized ${context} JSON:`, parseError);
      console.error(`Failed to repair sanitized ${context} JSON:`, repairError);
      if (context === "props") {
        const sanitized = removePII(JSON.stringify(obj));
        console.error("Sanitized props string:", sanitized);
      }
      return {};
    }
  }
}

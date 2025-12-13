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

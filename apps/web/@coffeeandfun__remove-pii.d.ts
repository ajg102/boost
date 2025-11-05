declare module "@coffeeandfun/remove-pii" {
  /**
   * Removes personally identifiable information from a JSON string.
   * @param jsonString - The JSON string to sanitize
   * @returns A sanitized JSON string with PII removed
   */
  export function removePII(jsonString: string): string;
  
  export default removePII;
}


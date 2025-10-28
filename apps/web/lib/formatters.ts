export const renderString = (str: any, fallback: string = "Not specified"): string => {
  if (!str || typeof str !== "string") return fallback;
  return str;
};

export const formatDate = (dateString: string | string[]): string => {
  try {
    if (Array.isArray(dateString)) {
      return dateString.map((date) => new Date(date).toLocaleDateString()).join(", ");
    }
    return new Date(dateString).toLocaleDateString();
  } catch {
    return Array.isArray(dateString) ? dateString.join(", ") : String(dateString);
  }
};

/**
 * Safely renders arrays as comma-separated strings
 * @param arr - Array to render
 * @param fallback - Fallback string if array is empty or invalid
 * @returns Comma-separated string or fallback
 */
export const renderArray = (arr: any[], fallback: string = "Not specified"): string => {
  if (!Array.isArray(arr) || arr.length === 0) return fallback;
  return arr.join(", ");
};

import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Combines and merges CSS class name inputs into a single string, resolving Tailwind conflicts.
 *
 * Accepts any values supported by `clsx` (strings, arrays, objects, booleans, etc.), normalizes them
 * into a class string, then runs `twMerge` to deduplicate and resolve Tailwind-specific class conflicts.
 *
 * @param inputs - Values to be combined into class names (types accepted by `clsx`)
 * @returns A merged className string suitable for use with Tailwind CSS
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Color mapping for form submission status base colors.
 * Maps base_color string values to Tailwind CSS classes for backgrounds, borders, and badges.
 * Supports both light and dark modes.
 */
export const statusColors: Record<
  string,
  { bg: string; border: string; badge: string; text: string }
> = {
  gray: {
    bg: "bg-gray-50 dark:bg-gray-900",
    border: "border-gray-200 dark:border-gray-800",
    badge:
      "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200 border-gray-300 dark:border-gray-700",
    text: "text-gray-900 dark:text-gray-100",
  },
  blue: {
    bg: "bg-blue-50 dark:bg-blue-950",
    border: "border-blue-200 dark:border-blue-800",
    badge:
      "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-700",
    text: "text-blue-900 dark:text-blue-100",
  },
  amber: {
    bg: "bg-amber-50 dark:bg-amber-950",
    border: "border-amber-200 dark:border-amber-800",
    badge:
      "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700",
    text: "text-amber-900 dark:text-amber-100",
  },
  yellow: {
    bg: "bg-yellow-50 dark:bg-yellow-950",
    border: "border-yellow-200 dark:border-yellow-800",
    badge:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-300 dark:border-yellow-700",
    text: "text-yellow-900 dark:text-yellow-100",
  },
  green: {
    bg: "bg-green-50 dark:bg-green-950",
    border: "border-green-200 dark:border-green-800",
    badge:
      "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-green-300 dark:border-green-700",
    text: "text-green-900 dark:text-green-100",
  },
  emerald: {
    bg: "bg-emerald-50 dark:bg-emerald-950",
    border: "border-emerald-200 dark:border-emerald-800",
    badge:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700",
    text: "text-emerald-900 dark:text-emerald-100",
  },
  red: {
    bg: "bg-red-50 dark:bg-red-950",
    border: "border-red-200 dark:border-red-800",
    badge:
      "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-red-300 dark:border-red-700",
    text: "text-red-900 dark:text-red-100",
  },
  rose: {
    bg: "bg-rose-50 dark:bg-rose-950",
    border: "border-rose-200 dark:border-rose-800",
    badge:
      "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-700",
    text: "text-rose-900 dark:text-rose-100",
  },
  purple: {
    bg: "bg-purple-50 dark:bg-purple-950",
    border: "border-purple-200 dark:border-purple-800",
    badge:
      "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 border-purple-300 dark:border-purple-700",
    text: "text-purple-900 dark:text-purple-100",
  },
  violet: {
    bg: "bg-violet-50 dark:bg-violet-950",
    border: "border-violet-200 dark:border-violet-800",
    badge:
      "bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200 border-violet-300 dark:border-violet-700",
    text: "text-violet-900 dark:text-violet-100",
  },
  indigo: {
    bg: "bg-indigo-50 dark:bg-indigo-950",
    border: "border-indigo-200 dark:border-indigo-800",
    badge:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700",
    text: "text-indigo-900 dark:text-indigo-100",
  },
  cyan: {
    bg: "bg-cyan-50 dark:bg-cyan-950",
    border: "border-cyan-200 dark:border-cyan-800",
    badge:
      "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200 border-cyan-300 dark:border-cyan-700",
    text: "text-cyan-900 dark:text-cyan-100",
  },
  teal: {
    bg: "bg-teal-50 dark:bg-teal-950",
    border: "border-teal-200 dark:border-teal-800",
    badge:
      "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200 border-teal-300 dark:border-teal-700",
    text: "text-teal-900 dark:text-teal-100",
  },
  pink: {
    bg: "bg-pink-50 dark:bg-pink-950",
    border: "border-pink-200 dark:border-pink-800",
    badge:
      "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200 border-pink-300 dark:border-pink-700",
    text: "text-pink-900 dark:text-pink-100",
  },
  orange: {
    bg: "bg-orange-50 dark:bg-orange-950",
    border: "border-orange-200 dark:border-orange-800",
    badge:
      "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 border-orange-300 dark:border-orange-700",
    text: "text-orange-900 dark:text-orange-100",
  },
  slate: {
    bg: "bg-slate-50 dark:bg-slate-900",
    border: "border-slate-200 dark:border-slate-800",
    badge:
      "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700",
    text: "text-slate-900 dark:text-slate-100",
  },
  zinc: {
    bg: "bg-zinc-50 dark:bg-zinc-900",
    border: "border-zinc-200 dark:border-zinc-800",
    badge:
      "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700",
    text: "text-zinc-900 dark:text-zinc-100",
  },
  neutral: {
    bg: "bg-neutral-50 dark:bg-neutral-900",
    border: "border-neutral-200 dark:border-neutral-800",
    badge:
      "bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200 border-neutral-300 dark:border-neutral-700",
    text: "text-neutral-900 dark:text-neutral-100",
  },
  stone: {
    bg: "bg-stone-50 dark:bg-stone-900",
    border: "border-stone-200 dark:border-stone-800",
    badge:
      "bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-200 border-stone-300 dark:border-stone-700",
    text: "text-stone-900 dark:text-stone-100",
  },
};

/**
 * Gets the color classes for a given base color, falling back to gray if not found.
 *
 * @param baseColor - The base color string (e.g., "blue", "green", "red")
 * @returns Color classes object with bg, border, badge, and text properties
 */
export function getStatusColors(baseColor: string): {
  bg: string;
  border: string;
  badge: string;
  text: string;
} {
  const normalizedColor = baseColor.toLowerCase().trim();
  return statusColors[normalizedColor] || statusColors.gray;
}

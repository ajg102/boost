/**
 * Boost Index Score Constants
 *
 * Defines business stage classifications based on score percentage.
 * The evaluation focuses on potential rather than current state, recognizing
 * that most scores will be in the lower to mid ranges, with anything over
 * 75% considered established.
 */

export interface BoostIndexStage {
  /** The label/name of the business stage */
  label: string;
  /** Short description focusing on potential */
  description: string;
  /** Color classes for UI display (background and text) */
  color: string;
  /** Border color for badges/cards */
  borderColor: string;
  /** Minimum percentage (inclusive) for this stage */
  minPercentage: number;
  /** Maximum percentage (exclusive) for this stage */
  maxPercentage: number;
}

/**
 * Boost Index Score Stages
 * Ordered from lowest to highest potential
 */
export const BOOST_INDEX_STAGES: readonly BoostIndexStage[] = [
  {
    label: "Emerging",
    description:
      "High potential at early stage. Foundational support and guidance needed to unlock growth trajectory.",
    color: "bg-purple-100 text-purple-800",
    borderColor: "border-purple-300",
    minPercentage: 0,
    maxPercentage: 25,
  },
  {
    label: "Developing",
    description:
      "Building foundation with promising signals. Early validation and strategic direction will accelerate progress.",
    color: "bg-blue-100 text-blue-800",
    borderColor: "border-blue-300",
    minPercentage: 25,
    maxPercentage: 40,
  },
  {
    label: "Growing",
    description:
      "Strong trajectory with scaling potential. Strategic resources and connections can unlock next-level growth.",
    color: "bg-cyan-100 text-cyan-800",
    borderColor: "border-cyan-300",
    minPercentage: 40,
    maxPercentage: 55,
  },
  {
    label: "Maturing",
    description:
      "Approaching establishment with solid foundation. Targeted support can help reach full potential and market position.",
    color: "bg-yellow-100 text-yellow-800",
    borderColor: "border-yellow-300",
    minPercentage: 55,
    maxPercentage: 75,
  },
  {
    label: "Established",
    description:
      "Well-positioned with mature operations. Ready for advanced strategic partnerships and market leadership opportunities.",
    color: "bg-green-100 text-green-800",
    borderColor: "border-green-300",
    minPercentage: 75,
    maxPercentage: 85,
  },
  {
    label: "Advanced",
    description:
      "Market leader potential with highly established operations. Prime candidate for strategic growth initiatives and ecosystem leadership.",
    color: "bg-emerald-100 text-emerald-800",
    borderColor: "border-emerald-300",
    minPercentage: 85,
    maxPercentage: 101, // 101 to include 100%
  },
] as const;

/**
 * Determine the Boost Index stage for a percentage score.
 *
 * The input is clamped to the 0–100 range and matched against stage ranges.
 * If no stage matches (unexpected), the first stage is returned as a fallback.
 *
 * @param percentage - Score percentage; values are clamped to 0–100
 * @returns The `BoostIndexStage` whose range includes the clamped percentage (fallbacks to the first stage if none match)
 */
export function getBoostIndexStage(percentage: number): BoostIndexStage {
  // Clamp percentage to valid range
  const clampedPercentage = Math.max(0, Math.min(100, percentage));

  // Find the stage that matches this percentage
  const stage = BOOST_INDEX_STAGES.find(
    (s) => clampedPercentage >= s.minPercentage && clampedPercentage < s.maxPercentage
  );

  // Fallback to the first stage if somehow no match (shouldn't happen)
  return stage || BOOST_INDEX_STAGES[0];
}

/**
 * Map a Boost Index percentage to corresponding UI color classes.
 *
 * @param percentage - Percentage score from 0 to 100
 * @returns An object with `color` and `borderColor` CSS class strings
 */
export function getBoostIndexColors(percentage: number): { color: string; borderColor: string } {
  const stage = getBoostIndexStage(percentage);
  return {
    color: stage.color,
    borderColor: stage.borderColor,
  };
}
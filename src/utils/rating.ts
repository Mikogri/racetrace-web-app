import type { RatingTone } from "../types/domain";

export function getRatingTone(value: number): RatingTone {
  const displayedValue = Math.round(value * 10) / 10;

  if (displayedValue >= 90) return "top";
  if (displayedValue >= 80) return "veryHigh";
  if (displayedValue >= 70) return "high";
  if (displayedValue >= 50) return "medium";
  return "low";
}

/** The colour each rating tone has in the ranking (`RatingValue`), for charts that mark a rating. */
export const ratingToneColors: Record<RatingTone, string> = {
  top: "var(--color-rating-performance-top)",
  veryHigh: "var(--color-rating-performance-high)",
  high: "var(--color-rating-high)",
  medium: "var(--color-rating-medium)",
  low: "var(--color-rating-low)",
};

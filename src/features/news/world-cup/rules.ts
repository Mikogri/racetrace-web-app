/**
 * The downhill World Cup rules of 2026 the story explains, from the UCI Regulations, part 4, in the
 * version of 1 January 2026: articles 4.11.011 (who goes through) and 4.11.020 (the points scale).
 */
export type EliteCategory = "men" | "women";

type CategoryRules = {
  /** Go straight to the final from Q1. */
  fromQ1: number;
  /** Join them from Q2. */
  fromQ2: number;
  /** World Cup points by place, from first; places beyond the list score nothing. */
  q1Points: readonly number[];
  finalPoints: readonly number[];
};

export const eliteRules: Record<EliteCategory, CategoryRules> = {
  men: {
    fromQ1: 20,
    fromQ2: 10,
    q1Points: [
      50, 40, 30, 25, 22, 20, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5,
    ],
    finalPoints: [
      250, 210, 180, 160, 140, 125, 110, 95, 80, 75, 71, 68, 65, 63, 60, 58, 56,
      54, 52, 50, 48, 46, 44, 42, 40, 38, 36, 34, 32, 30,
    ],
  },
  women: {
    fromQ1: 10,
    fromQ2: 5,
    q1Points: [50, 40, 30, 25, 20, 16, 14, 12, 10, 5],
    finalPoints: [
      250, 210, 180, 150, 120, 90, 80, 70, 60, 50, 48, 44, 40, 35, 30,
    ],
  },
};

export const finalSize = (category: EliteCategory) =>
  eliteRules[category].fromQ1 + eliteRules[category].fromQ2;

/** World Cup points of one round; `final` is null for a rider without a result in the final. */
export function roundPoints(
  category: EliteCategory,
  q1: number,
  final: number | null,
  lastRound = false,
) {
  const { q1Points, finalPoints } = eliteRules[category];
  const fromQ1 = lastRound ? 0 : (q1Points[q1 - 1] ?? 0);
  const fromFinal = final == null ? 0 : (finalPoints[final - 1] ?? 0);
  return { q1: fromQ1, final: fromFinal, total: fromQ1 + fromFinal };
}

export function ordinal(place: number) {
  const tens = place % 100;
  if (tens >= 11 && tens <= 13) return `${place}th`;
  return `${place}${["th", "st", "nd", "rd"][place % 10] ?? "th"}`;
}

import { eliteRules, type EliteCategory } from "./rules";

/** Riders at the start of the drawn event. The real number differs from round to round. */
export const exampleField: Record<EliteCategory, number> = {
  men: 90,
  women: 40,
};

const COLUMN_WIDTH = 270;
const COLUMN_GAP = 45;
export const FLOW_WIDTH = 3 * COLUMN_WIDTH + 2 * COLUMN_GAP;
export const FLOW_HEIGHT = 270;
const ROW = 30;

type Point = readonly [x: number, y: number];
export type FlowState = "waiting" | "q1" | "q2" | "out";

/** The slot of the rider at `index` (0 is the best) in a column; 10 men or 5 women share a row. */
export function slot(
  category: EliteCategory,
  column: number,
  index: number,
): Point {
  const perRow = category === "men" ? 10 : 5;
  const step = COLUMN_WIDTH / perRow;
  return [
    column * (COLUMN_WIDTH + COLUMN_GAP) + ((index % perRow) + 0.5) * step,
    (Math.floor(index / perRow) + 0.5) * ROW,
  ];
}

/** A fixed, even shuffle: 37 shares no factor with any field size used here. */
const shuffled = (index: number, size: number) => (index * 37 + 11) % size;

function ease(value: number, from: number, to: number) {
  const share = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return share * share * (3 - 2 * share);
}

const between = (a: Point, b: Point, share: number): Point => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
];

/**
 * Every rider of the field at a moment of the animation (0–1), by their place in Q1: the start
 * order sorts itself into the result, the best leave for the final, the rest for Q2.
 */
export function flowAt(category: EliteCategory, moment: number) {
  const size = exampleField[category];
  const { fromQ1, fromQ2 } = eliteRules[category];
  return Array.from({ length: size }, (_, place) => {
    const ranked = slot(category, 0, place);
    const start = between(
      slot(category, 0, shuffled(place, size)),
      ranked,
      ease(moment, 0.08, 0.22),
    );
    if (place < fromQ1) {
      const share = ease(moment, 0.27, 0.41);
      return {
        point: between(start, slot(category, 2, place), share),
        state: (moment > 0.24 ? "q1" : "waiting") as FlowState,
        inFinal: share === 1,
      };
    }
    const inQ2 = place - fromQ1;
    const q2Size = size - fromQ1;
    const placeInQ2 = shuffled(inQ2, q2Size);
    const arrived = between(
      start,
      slot(category, 1, inQ2),
      ease(moment, 0.41, 0.53),
    );
    const sorted = between(
      arrived,
      slot(category, 1, placeInQ2),
      ease(moment, 0.56, 0.69),
    );
    const through = placeInQ2 < fromQ2;
    const share = through ? ease(moment, 0.74, 0.86) : 0;
    return {
      point: between(sorted, slot(category, 2, fromQ1 + placeInQ2), share),
      state: (moment > 0.71
        ? through
          ? "q2"
          : "out"
        : "waiting") as FlowState,
      inFinal: share === 1,
    };
  });
}

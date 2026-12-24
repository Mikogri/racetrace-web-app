import { HEAVIER, LIGHTER } from "./physics";

/** White is always the lighter system, gold the heavier one. */
export type Tone = "lighter" | "heavier";

export const examples = [
  { tone: "lighter", name: "Lighter", mass: LIGHTER },
  { tone: "heavier", name: "Heavier", mass: HEAVIER },
] as const;

export const whole = (value: number) =>
  Math.round(value).toLocaleString("en-US");

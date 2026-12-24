import { describe, expect, it } from "vitest";
import {
  brake,
  corner,
  corneringForce,
  DRAG_AREA,
  dragForce,
  forces,
  HEAVIER,
  kineticEnergy,
  LIGHTER,
  LOSSES,
  metresPerSecond,
  momentum,
  roll,
  speedAfter,
  terminalSpeed,
} from "./physics";

const fast = metresPerSecond(60);
const slow = metresPerSecond(20);
const lighter = { mass: LIGHTER, dragArea: DRAG_AREA };
const heavier = { mass: HEAVIER, dragArea: DRAG_AREA };
const flat = { grade: 0, losses: LOSSES };

describe("the figures quoted in the story", () => {
  it("gives the drag example", () => {
    expect(dragForce(fast)).toBeCloseTo(85, 1);
    expect(85 / LIGHTER).toBeCloseTo(1.024, 3);
    expect(85 / HEAVIER).toBeCloseTo(0.752, 3);
    expect(1 - LIGHTER / HEAVIER).toBeCloseTo(0.265, 3);
  });

  it("gives momentum, braking energy and cornering force", () => {
    expect(momentum(LIGHTER, fast)).toBeCloseTo(1383, 0);
    expect(momentum(HEAVIER, fast)).toBeCloseTo(1883, 0);
    const shed = (mass: number) =>
      (kineticEnergy(mass, fast) - kineticEnergy(mass, slow)) / 1000;
    expect(shed(LIGHTER)).toBeCloseTo(10.25, 2);
    expect(shed(HEAVIER)).toBeCloseTo(13.95, 2);
    expect(corneringForce(LIGHTER, slow, 5)).toBeCloseTo(512, 0);
    expect(corneringForce(HEAVIER, slow, 5)).toBeCloseTo(698, 0);
    expect(HEAVIER / LIGHTER - 1).toBeCloseTo(0.361, 3);
  });
});

describe("rolling", () => {
  const slope = { grade: 0.2, losses: LOSSES };

  it("sets off alike at any mass, because gravity and losses scale with it", () => {
    expect(forces(heavier, slope, 0).acceleration).toBeCloseTo(
      forces(lighter, slope, 0).acceleration,
      10,
    );
  });

  it("has a top speed that grows with the square root of mass over drag area", () => {
    const top = terminalSpeed(lighter, slope);
    expect(terminalSpeed(heavier, slope) / top).toBeCloseTo(
      Math.sqrt(HEAVIER / LIGHTER),
      6,
    );
    expect(roll(lighter, slope, 0, 200).speed.at(-1)).toBeCloseTo(top, 2);
  });

  it("gives no advantage when drag area grows as much as mass", () => {
    const bigger = {
      mass: HEAVIER,
      dragArea: DRAG_AREA * (HEAVIER / LIGHTER),
    };
    expect(roll(bigger, slope, 0, 20).distance.at(-1)).toBeCloseTo(
      roll(lighter, slope, 0, 20).distance.at(-1)!,
      6,
    );
  });

  it("matches the exact solution on the flat", () => {
    // v² falls exponentially with distance when drag grows with v² and losses are steady.
    const k = dragForce(1) / LIGHTER;
    const steady = forces(lighter, flat, 1).rolling / LIGHTER;
    const exact = Math.sqrt(
      (fast ** 2 + steady / k) * Math.exp(-2 * k * 100) - steady / k,
    );
    expect(speedAfter(roll(lighter, flat, fast, 20), 100)).toBeCloseTo(
      exact,
      1,
    );
  });

  it("stays put on a slope too shallow to roll", () => {
    const shallow = { grade: 0.02, losses: 0.05 };
    expect(terminalSpeed(lighter, shallow)).toBe(0);
    expect(roll(lighter, shallow, 0, 5).distance.at(-1)).toBe(0);
  });
});

describe("braking and cornering", () => {
  it("stretches braking with mass only when the force is the same", () => {
    const distance = (mass: number, brakes: Parameters<typeof brake>[3]) =>
      brake(mass, fast, slow, brakes).distance;
    const force = { limit: "force", force: 500 } as const;
    expect(distance(HEAVIER, force) / distance(LIGHTER, force)).toBeCloseTo(
      HEAVIER / LIGHTER,
      6,
    );
    const grip = { limit: "grip", grip: 0.6 } as const;
    expect(distance(HEAVIER, grip)).toBeCloseTo(distance(LIGHTER, grip), 6);
  });

  it("reaches the grip limit at the same speed whatever the mass", () => {
    for (const speed of [4, 5, 6, 7])
      expect(corner(HEAVIER, speed, 5, 0.7).holds).toBe(
        corner(LIGHTER, speed, 5, 0.7).holds,
      );
    const sliding = corner(LIGHTER, 7, 5, 0.7);
    expect(sliding.holds).toBe(false);
    expect(sliding.ridden).toBeGreaterThan(5);
  });
});

import { describe, expect, it } from "vitest";
import {
  axleAt,
  axleDirection,
  bumpPass,
  chainGrowth,
  drivetrainAt,
  pedalKickback,
  PIVOTS,
  rearwardAt,
  SAG,
  TRAVEL,
  BUMP_HEIGHT,
} from "./kinematics";

const travels = [0, 40, 80, 120, 160, TRAVEL];

describe("axle path", () => {
  it("keeps the axle on a circle about the main pivot", () => {
    for (const layout of ["low", "high"] as const) {
      const radius = (travel: number) => {
        const axle = axleAt(layout, travel);
        return Math.hypot(axle.x - PIVOTS[layout].x, axle.y - PIVOTS[layout].y);
      };
      for (const travel of travels)
        expect(radius(travel)).toBeCloseTo(radius(0), 6);
    }
  });

  it("starts both layouts at one point and sends the high pivot further back", () => {
    expect(axleAt("low", 0).x).toBeCloseTo(axleAt("high", 0).x, 6);
    expect(rearwardAt("high", TRAVEL)).toBeGreaterThan(25);
    expect(rearwardAt("low", TRAVEL)).toBeLessThan(0);
  });

  it("moves rearward only while the axle is below the pivot", () => {
    expect(axleDirection("high", 0).x).toBeLessThan(0);
    expect(axleDirection("high", TRAVEL).x).toBeGreaterThan(0);
  });
});

describe("chain", () => {
  it("grows most with a high pivot and no idler, and not at all over the idler", () => {
    expect(chainGrowth("high", TRAVEL, false)).toBeGreaterThan(
      chainGrowth("low", TRAVEL, false) * 2,
    );
    for (const travel of travels)
      expect(pedalKickback("high", travel, true)).toBeCloseTo(0, 6);
    expect(pedalKickback("low", TRAVEL, false)).toBeGreaterThan(5);
  });

  it("keeps the chain's length while the derailleur cage swings", () => {
    for (const [layout, idler] of [
      ["low", false],
      ["high", false],
      ["high", true],
    ] as const)
      for (const travel of travels)
        expect(drivetrainAt(layout, travel, idler).length).toBeCloseTo(
          drivetrainAt(layout, 0, idler).length,
          2,
        );
  });
});

describe("square-edged bump", () => {
  it("lifts both wheels by the bump's height and sets them down again", () => {
    for (const layout of ["low", "high"] as const) {
      const peak = Math.max(
        ...Array.from(
          { length: 101 },
          (_, index) => bumpPass(layout, index / 100).travel,
        ),
      );
      expect(peak).toBeCloseTo(SAG + BUMP_HEIGHT, 1);
      expect(bumpPass(layout, 0).travel).toBeCloseTo(SAG, 1);
      expect(bumpPass(layout, 1).travel).toBeCloseTo(SAG, 1);
    }
  });

  it("points the high pivot's axle path closer to the first push", () => {
    const first = (layout: "low" | "high") =>
      Array.from({ length: 401 }, (_, i) => bumpPass(layout, i / 400)).find(
        (pass) => pass.mismatch != null,
      )!.mismatch!;
    expect(first("high")).toBeLessThan(first("low"));
  });
});

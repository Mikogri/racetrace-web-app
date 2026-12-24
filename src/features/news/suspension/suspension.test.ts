import { describe, expect, it } from "vitest";
import {
  contactShare,
  raceTrack,
  repeatedHits,
  ride,
  singleWheel,
  travelBetween,
  wholeBike,
} from "./ride";
import {
  airSpring,
  coilForce,
  NEGATIVE_VOLUME,
  rampStroke,
  TRAVEL,
} from "./springs";

const force = (travel: number, tokens = 0, psi = 85) =>
  airSpring(travel, { psi, tokens }).force;

describe("springs", () => {
  it("adds the same force every millimetre in a coil, more and more in air", () => {
    expect(coilForce(200, 8) - coilForce(100, 8)).toBe(coilForce(100, 8));
    expect(force(200) - force(150)).toBeGreaterThan(force(150) - force(100));
  });

  it("starts from equal chambers and moves off more easily with a large negative one", () => {
    const start = airSpring(0, { psi: 85 });
    expect(start.force).toBeCloseTo(0, 6);
    expect(start.positivePsi).toBeCloseTo(start.negativePsi, 6);
    const first = (negativeVolume: number) =>
      airSpring(10, { psi: 85, negativeVolume }).force;
    expect(first(NEGATIVE_VOLUME.large)).toBeLessThan(
      first(NEGATIVE_VOLUME.small),
    );
  });

  it("changes the end of the travel with tokens far more than the start", () => {
    const gain = (travel: number) => force(travel, 4) / force(travel);
    expect(gain(40)).toBeLessThan(1.1);
    expect(gain(TRAVEL)).toBeGreaterThan(1.4);
  });

  it("ramps up with a closed valve only when the stroke is fast", () => {
    const end = (clicks: number, stroke: "slow" | "fast") =>
      rampStroke(85, clicks, stroke).at(-1)!.force;
    expect(end(16, "fast")).toBeGreaterThan(end(16, "slow") * 1.2);
    expect(end(0, "fast") / end(0, "slow")).toBeLessThan(1.05);
    expect(end(16, "fast")).toBeGreaterThan(end(8, "fast"));
    // MRP: up to about four volume spacers.
    expect(end(16, "fast")).toBeLessThanOrEqual(force(TRAVEL, 4) * 1.02);
  });
});

describe("ride", () => {
  const hits = (rebound: number) =>
    ride(repeatedHits, singleWheel, { spring: 1, compression: 3, rebound }, 6);

  it("rests at its sag on smooth ground", () => {
    const result = hits(4);
    expect(travelBetween(result, 0, 1.5).deepest).toBeCloseTo(result.sag, 0);
  });

  it("packs down with slow rebound and keeps swinging with fast rebound", () => {
    const mean = (rebound: number) =>
      travelBetween(hits(rebound), 3, 10.8).mean;
    expect(mean(9)).toBeGreaterThan(mean(4) * 1.5);
    const swing = (rebound: number) => {
      const after = Array.from(hits(rebound).body).slice(-250);
      return Math.max(...after) - Math.min(...after);
    };
    expect(swing(0)).toBeGreaterThan(swing(4) * 1.3);
    expect(contactShare(hits(9))).toBeLessThan(contactShare(hits(4)));
  });

  it("bottoms out a soft setup only at race speed, while a firm one is barely used slowly", () => {
    const soft = { spring: 0.8, compression: 2, rebound: 4 };
    const firm = { spring: 1.35, compression: 6, rebound: 4 };
    const pass = (setup: typeof soft, speed: number) =>
      ride(raceTrack, wholeBike, setup, speed);
    const deepest = (setup: typeof soft, speed: number) =>
      travelBetween(pass(setup, speed), 18, 22).deepest;
    expect(pass(soft, 5).bottomOuts).toBe(0);
    expect(pass(soft, 11).bottomOuts).toBeGreaterThan(0);
    expect(pass(firm, 11).bottomOuts).toBe(0);
    expect(deepest(firm, 5)).toBeLessThan(TRAVEL / 2);
    expect(deepest(firm, 11)).toBeGreaterThan(deepest(firm, 5) * 1.3);
  });
});

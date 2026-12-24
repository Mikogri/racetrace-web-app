import { describe, expect, it } from "vitest";
import {
  arrivalCurve,
  eraColor,
  hashString,
  linkCurve,
  placeTeams,
  project,
  seeded,
  segmentDistance,
  type Vec3,
} from "./transfer-map-geometry";
import type { BoardTeam } from "./transfer-board";

const team = (id: string, date: string): BoardTeam => ({
  id,
  name: `Team ${id}`,
  code: null,
  rows: [],
  date,
  incoming: 0,
  outgoing: 0,
});

describe("transfer map geometry", () => {
  it("gives the same numbers for the same seed and different ones otherwise", () => {
    const a = seeded("link:1");
    const b = seeded("link:1");
    const c = seeded("link:2");
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect([c(), c(), c()]).not.toEqual(first);
    expect(hashString("x")).toBe(hashString("x"));
  });

  it("draws each move between its two teams with a shape of its own", () => {
    const from: Vec3 = [-100, 0, 0];
    const to: Vec3 = [100, 50, 20];
    const curve = linkCurve(from, to, "1-2");
    expect(curve[0]).toEqual(from);
    curve
      .at(-1)!
      .forEach((value, axis) => expect(value).toBeCloseTo(to[axis]!, 6));
    expect(linkCurve(from, to, "1-2")).toEqual(curve);
    expect(linkCurve(from, to, "3-4")).not.toEqual(curve);
  });

  it("brings a new rider in from empty space", () => {
    const to: Vec3 = [10, 10, 10];
    const curve = arrivalCurve(to, "new-5");
    const start = curve[0]!;
    const distance = Math.hypot(start[0] - 10, start[1] - 10, start[2] - 10);
    expect(distance).toBeGreaterThan(60);
    curve.at(-1)!.forEach((value) => expect(value).toBeCloseTo(10, 6));
  });

  it("places teams as a spiral, from the centre outwards in time", () => {
    const { positions, time } = placeTeams([
      team("late", "2026-06-01"),
      team("early", "2026-01-01"),
      team("middle", "2026-03-01"),
    ]);
    const distance = (id: string) => {
      const [x, , z] = positions.get(id)!;
      return Math.hypot(x, z);
    };
    expect(distance("early")).toBeLessThan(distance("middle"));
    expect(distance("middle")).toBeLessThan(distance("late"));
    expect([time.get("early"), time.get("late")]).toEqual([0, 1]);
    expect(placeTeams([team("late", "2026-06-01")]).positions).toEqual(
      placeTeams([team("late", "2026-06-01")]).positions,
    );
  });

  it("blends era colours from cyan to amber", () => {
    expect(eraColor(0)).toEqual([62, 198, 214]);
    expect(eraColor(1)).toEqual([245, 165, 36]);
    expect(eraColor(-1)).toEqual(eraColor(0));
  });

  it("projects nearer points larger and zoom scales the view", () => {
    const camera = { yaw: 0, pitch: 0, zoom: 1 };
    const near = project([0, 0, 100], camera, 800, 600, 1000, 500);
    const far = project([0, 0, -100], camera, 800, 600, 1000, 500);
    expect(near.scale).toBeGreaterThan(far.scale);
    expect(near.depth).toBeGreaterThan(far.depth);
    const zoomed = project(
      [100, 0, 0],
      { ...camera, zoom: 2 },
      800,
      600,
      1000,
      500,
    );
    const plain = project([100, 0, 0], camera, 800, 600, 1000, 500);
    expect(zoomed.x - 400).toBeCloseTo((plain.x - 400) * 2, 6);
  });

  it("measures the distance to a segment", () => {
    expect(segmentDistance(5, 3, 0, 0, 10, 0)).toBe(3);
    expect(segmentDistance(-4, 3, 0, 0, 10, 0)).toBe(5);
  });
});

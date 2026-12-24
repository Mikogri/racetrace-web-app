import { describe, expect, it } from "vitest";
import { exampleField, flowAt } from "./flow";
import { eliteRules, finalSize, ordinal, roundPoints } from "./rules";
import { leadChanges, seasonRiders, SEASON_ROUNDS } from "./season";
import {
  clock,
  courseProgress,
  leaderTimes,
  runEnd,
  signed,
  timingRows,
} from "./timing";

describe("World Cup rules of 2026", () => {
  it("sends 20 + 10 men and 10 + 5 women to the final", () => {
    expect(finalSize("men")).toBe(30);
    expect(finalSize("women")).toBe(15);
  });

  it("scores exactly the riders who go through and those in the final", () => {
    for (const category of ["men", "women"] as const) {
      const { fromQ1, q1Points, finalPoints } = eliteRules[category];
      expect(q1Points).toHaveLength(fromQ1);
      expect(finalPoints).toHaveLength(finalSize(category));
      for (const scale of [q1Points, finalPoints])
        expect([...scale].sort((a, b) => b - a)).toEqual(scale);
    }
  });

  it("adds Q1 and the final, except in the last round", () => {
    expect(roundPoints("men", 1, 1)).toEqual({
      q1: 50,
      final: 250,
      total: 300,
    });
    expect(roundPoints("men", 1, 1, true).total).toBe(250);
    expect(roundPoints("women", 4, 5).total).toBe(145);
    expect(roundPoints("men", 21, 30).total).toBe(30);
    expect(roundPoints("women", 2, null).total).toBe(40);
  });

  it("can give second place more points than the winner, as the story says", () => {
    expect(roundPoints("men", 21, 1).total).toBe(250);
    expect(roundPoints("men", 1, 2).total).toBe(260);
  });

  it("writes places as ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 30].map(ordinal)).toEqual(
      "1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 30th".split(" "),
    );
  });
});

describe("the example season", () => {
  it("is won without a single win, as the story says", () => {
    const [a, b] = seasonRiders;
    const wins = (rider: typeof a | typeof b) =>
      rider.rounds.filter(({ final }) => final === 1).length;
    expect(SEASON_ROUNDS).toBe(9);
    expect([wins(a), wins(b)]).toEqual([3, 0]);
    expect([a.totals.at(-1), b.totals.at(-1)]).toEqual([1539, 1642]);
    expect(leadChanges()).toBe(5);
  });
});

describe("the timing screen", () => {
  it("wins from behind at every split", () => {
    const rows = timingRows("strong");
    expect(rows.slice(0, 4).every(({ gap }) => gap > 0)).toBe(true);
    expect(rows.at(-1)).toMatchObject({ position: 1 });
    expect(clock(rows.at(-1)!.time)).toBe("3:04.290");
  });

  it("leads early and still finishes third", () => {
    expect(timingRows("fade").map(({ position }) => position)).toEqual([
      1, 1, 1, 2, 3,
    ]);
  });

  it("adds the sectors up to the finish time", () => {
    const rows = timingRows("strong");
    expect(rows.reduce((sum, { sector }) => sum + sector, 0)).toBeCloseTo(
      rows.at(-1)!.time,
    );
  });

  it("stops an unfinished run between two splits", () => {
    expect(timingRows("dnf")).toHaveLength(2);
    const stop = courseProgress("dnf", 999);
    expect(stop).toBe(courseProgress("dnf", runEnd("dnf")));
    expect(stop).toBeGreaterThan(0.4);
    expect(stop).toBeLessThan(0.59);
    expect(courseProgress("strong", 0)).toBe(0);
    expect(courseProgress("strong", 999)).toBe(1);
  });

  it("formats clocks and gaps", () => {
    expect(clock(leaderTimes[0])).toBe("32.410");
    expect(clock(62.5, 1)).toBe("1:02.5");
    expect(signed(-0.37)).toBe("−0.370");
  });
});

describe("the qualification flow", () => {
  it.each(["men", "women"] as const)(
    "fills the final of the %s",
    (category) => {
      const { fromQ1, fromQ2 } = eliteRules[category];
      const end = flowAt(category, 1);
      const count = (state: string) =>
        end.filter((rider) => rider.state === state).length;
      expect(end).toHaveLength(exampleField[category]);
      expect([count("q1"), count("q2")]).toEqual([fromQ1, fromQ2]);
      expect(end.filter(({ inFinal }) => inFinal)).toHaveLength(
        finalSize(category),
      );
      // No two riders share a slot, before or after.
      for (const moment of [0, 0.24, 0.55, 0.7, 1])
        expect(
          new Set(flowAt(category, moment).map(({ point }) => point.join()))
            .size,
        ).toBe(exampleField[category]);
    },
  );
});

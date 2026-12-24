import { describe, expect, it } from "vitest";
import type {
  Championship,
  InsightRound,
  SectorImpactCell,
} from "./api/get-season-insights";
import {
  battleChart,
  impactLevel,
  impactScale,
  sectorExtremes,
  sectorMap,
  spreadSummary,
  leadBars,
  countryPoints,
  heat,
  heatColor,
  swingBars,
} from "./season-insights";

const round = (roundId: string, roundNumber: number): InsightRound => ({
  roundId,
  roundNumber,
  venue: `Venue ${roundId}`,
  countryCode: null,
  startDate: null,
  levelCode: "world_cup",
  levelName: "World Cup",
  completed: true,
});

const cell = (
  roundId: string,
  sectorIndex: number,
  impact: number,
  session = "final",
): SectorImpactCell => ({
  roundId,
  session,
  sectorIndex,
  riders: 30,
  impact,
  relativeImpact: impact * 2,
  positionImpact: null,
});

describe("sector impact map", () => {
  it("keeps the lowest level for the very lowest sectors only", () => {
    const scale = impactScale(Array.from({ length: 26 }, (_, index) => index));
    expect(
      [0, 1, 3, 9, 15, 25].map((value) => impactLevel(value, scale)),
    ).toEqual([0, 0, 1, 2, 3, 4]);
  });

  it("orders columns by sector, then session, and drops rounds without any", () => {
    const rounds = [round("1", 1), round("2", 2), round("3", 3)];
    const map = sectorMap(
      rounds,
      [
        cell("1", 1, 1),
        cell("1", 2, 2),
        cell("2", 1, 4, "q1"),
        cell("9", 3, 5, "quali"),
      ],
      ["final", "q1", "q2", "quali"],
    );
    expect(map.columns).toEqual([
      { session: "final", sector: 1 },
      { session: "q1", sector: 1 },
      { session: "final", sector: 2 },
    ]);
    expect(map.rows.map((row) => row.round.roundId)).toEqual(["1", "2"]);
    expect(map.rows[0]!.cells.map((item) => item?.impact ?? null)).toEqual([
      1,
      null,
      2,
    ]);
    expect(map.rows[1]!.cells.map((item) => item?.impact ?? null)).toEqual([
      null,
      4,
      null,
    ]);
  });

  it("finds the highest and lowest impact sectors, skipping missing values", () => {
    const extremes = sectorExtremes(
      [cell("1", 1, 0.4), cell("1", 2, 2.5), cell("2", 1, 1)],
      "time",
    );
    expect(extremes?.highest.cell.sectorIndex).toBe(2);
    expect(extremes?.lowest.value).toBe(0.4);
    expect(sectorExtremes([cell("1", 1, 1)], "position")).toBeNull();
  });
});

describe("championship battle", () => {
  it("draws a rider dashed from the round they can no longer win", () => {
    const championship: Championship = {
      pointsSystemId: "43",
      name: "World Cup",
      levelCode: "world_cup",
      roundIds: ["1", "2", "3"],
      countries: [],
      completedRounds: 3,
      complete: true,
      maxPoints: [],
      championRiderId: "a",
      clinchedAfterRoundId: "2",
      riders: [
        {
          riderId: "a",
          name: "A",
          countryCode: null,
          position: 1,
          total: 900,
          eliminatedAfterRoundId: null,
          steps: ["1", "2", "3"].map((roundId, index) => ({
            roundId,
            points: 300,
            total: 300 * (index + 1),
          })),
        },
        {
          riderId: "b",
          name: "B",
          countryCode: null,
          position: 2,
          total: 30,
          eliminatedAfterRoundId: "2",
          steps: ["1", "2", "3"].map((roundId, index) => ({
            roundId,
            points: 10,
            total: 10 * (index + 1),
          })),
        },
      ],
    };
    const chart = battleChart(
      championship,
      [round("1", 1), round("2", 2), round("3", 3)],
      1,
      ["b"],
    );
    expect(chart.rows.map((row) => row.b)).toEqual([10, 20, null]);
    expect(chart.rows.map((row) => row["b:out"])).toEqual([null, 20, 30]);
    expect(chart.rows.map((row) => row.label)).toEqual(["R1", "R2", "R3"]);
    expect(chart.riders[0]!.champion).toBe(true);
    expect(chart.riders[1]!.eliminatedAfter?.roundId).toBe("2");
    expect(chart.riders[1]!.worldChampion).toBe(true);
    expect(chart.clinchedAfter?.roundId).toBe("2");
  });
});

describe("season field spread", () => {
  it("averages every final's thresholds by share of the field", () => {
    const rows = spreadSummary([
      {
        roundId: "1",
        spread: {
          fieldSize: 30,
          points: [
            { position: 3, gapToLeader: 2 },
            { position: 5, gapToLeader: 3 },
            { position: 10, gapToLeader: 5 },
            { position: 20, gapToLeader: 7 },
          ],
        },
      },
      {
        roundId: "2",
        spread: {
          fieldSize: 80,
          points: [
            { position: 3, gapToLeader: 1 },
            { position: 13, gapToLeader: 4 },
            { position: 27, gapToLeader: 6 },
            { position: 53, gapToLeader: 9 },
          ],
        },
      },
    ]);
    expect(rows.map((row) => row.slot)).toEqual([
      "Winner",
      "P3",
      "Top 1/6",
      "Top 1/3",
      "Top 2/3",
    ]);
    expect(rows.map((row) => row.average)).toEqual([0, 1.5, 3.5, 5.5, 8]);
    expect(rows[4]!.max).toEqual({ gap: 9, roundId: "2" });
    expect(rows[1]!.min).toEqual({ gap: 1, roundId: "2" });
  });

  it("keeps the biggest climbs first and the biggest drops last", () => {
    const bars = swingBars(
      [3, -10, 25, -2, 0, 7].map((change) => ({ change })),
      2,
    );
    expect(bars.map((bar) => bar.change)).toEqual([25, 7, -2, -10]);
  });
});

describe("lead bars", () => {
  it("gives the winner's margin over second and points per round", () => {
    const rider = (riderId: string, totals: number[]) => ({
      riderId,
      name: riderId,
      countryCode: null,
      position: 1,
      total: totals.at(-1)!,
      steps: totals.map((total, index) => ({
        roundId: String(index + 1),
        points: 0,
        total,
      })),
      eliminatedAfterRoundId: null,
    });
    const result = leadBars(
      {
        pointsSystemId: "wc",
        name: "World Cup",
        levelCode: null,
        roundIds: ["1", "2", "3"],
        completedRounds: 2,
        complete: false,
        maxPoints: [
          { roundId: "1", points: 250 },
          { roundId: "2", points: 250 },
        ],
        riders: [rider("a", [100, 150]), rider("b", [120, 130])],
        countries: [],
        championRiderId: null,
        clinchedAfterRoundId: null,
      },
      [round("1", 1), round("2", 2), { ...round("3", 3), completed: false }],
    );
    expect(result?.riderId).toBe("a");
    expect(result?.rows).toEqual([
      {
        roundId: "1",
        label: "R1",
        lead: -20,
        gained: 100,
        total: 100,
        secondTotal: 120,
        leadBar: [100, 120],
        gainedBar: [0, 100],
        high: 250,
        candle: [0, 250],
        average: 100,
      },
      {
        roundId: "2",
        label: "R2",
        lead: 20,
        gained: 50,
        total: 150,
        secondTotal: 130,
        leadBar: [130, 150],
        gainedBar: [100, 150],
        high: 350,
        candle: [100, 350],
        average: 125,
      },
    ]);
  });
});

describe("country points", () => {
  it("merges two spellings of one country and keeps the best rider", () => {
    const country = (
      countryCode: string,
      points: number,
      riders: number,
      best: number,
    ) => ({
      countryCode,
      points,
      riders,
      bestRiderId: `${countryCode}-best`,
      bestName: countryCode,
      bestTotal: best,
    });
    const result = countryPoints({
      pointsSystemId: "wc",
      name: "World Cup",
      levelCode: null,
      roundIds: [],
      completedRounds: 0,
      complete: false,
      maxPoints: [],
      riders: [],
      countries: [
        country("FRA", 300, 2, 250),
        country("DEU", 200, 1, 200),
        country("GER", 120, 3, 90),
        country("AIN", 50, 1, 50),
        country("USA", 0, 1, 0),
      ],
      championRiderId: null,
      clinchedAfterRoundId: null,
    });
    expect(result).toEqual([
      {
        iso: "276",
        code: "DEU",
        points: 320,
        riders: 4,
        best: { riderId: "DEU-best", name: "DEU", total: 200 },
      },
      {
        iso: "250",
        code: "FRA",
        points: 300,
        riders: 2,
        best: { riderId: "FRA-best", name: "FRA", total: 250 },
      },
      {
        iso: null,
        code: "AIN",
        points: 50,
        riders: 1,
        best: { riderId: "AIN-best", name: "AIN", total: 50 },
      },
    ]);
  });
});

describe("map heat", () => {
  it("leans to green and reads the colour from the stops", () => {
    expect(heat(0, 100)).toBe(0);
    expect(heat(100, 100)).toBe(100);
    expect(heat(25, 100)).toBe(57);
    expect(heatColor(0)).toBe("rgb(110 22 32)");
    expect(heatColor(30)).toBe("rgb(214 64 58)");
    expect(heatColor(100)).toBe("rgb(110 255 150)");
    expect(heatColor(72.5)).toBe("rgb(70 180 103)");
  });
});

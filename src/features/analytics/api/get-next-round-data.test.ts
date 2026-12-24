import { describe, expect, it } from "vitest";
import {
  countdownParts,
  daysUntil,
  podiumLeaders,
  trackEditions,
  previousEdition,
  type SeasonRound,
} from "./get-next-round-data";

const round = (overrides: Partial<SeasonRound>): SeasonRound => ({
  roundId: "1",
  season: 2026,
  roundNumber: 1,
  startDate: "2026-05-29",
  endDate: "2026-05-30",
  status: "completed",
  trackId: "4",
  trackName: null,
  venueName: "Loudenvielle",
  countryCode: "FRA",
  competitionClassCode: "world_cup",
  competitionClassName: null,
  imageUrl: null,
  ...overrides,
});

describe("next round data", () => {
  it("finds the latest completed race on the same track before the round", () => {
    const rounds = [
      round({ roundId: "a", startDate: "2025-05-30" }),
      round({ roundId: "b", startDate: "2026-05-29" }),
      round({ roundId: "c", startDate: "2026-06-12", trackId: "5" }),
      round({ roundId: "d", startDate: "2027-05-28", status: "upcoming" }),
    ];
    expect(previousEdition(rounds, "4", "2027-05-28")?.roundId).toBe("b");
    expect(previousEdition(rounds, "4", "2026-05-29")?.roundId).toBe("a");
    expect(previousEdition(rounds, "9", "2027-05-28")).toBeNull();
    expect(previousEdition(rounds, null, "2027-05-28")).toBeNull();
  });

  it("counts whole days to the start in UTC", () => {
    const today = new Date("2026-12-17T23:30:00Z");
    expect(daysUntil("2026-12-18", today)).toBe(1);
    expect(daysUntil("2026-12-17", today)).toBe(0);
    expect(daysUntil("2027-05-28", today)).toBe(162);
    expect(daysUntil(null, today)).toBeNull();
  });

  it("lists the completed editions on a track, newest first", () => {
    const rounds = [
      round({ roundId: "a", startDate: "2024-05-30" }),
      round({ roundId: "b", startDate: "2026-05-29" }),
      round({ roundId: "b", startDate: "2026-05-29" }),
      round({ roundId: "c", startDate: "2025-06-12", trackId: "5" }),
      round({ roundId: "d", startDate: "2027-05-28", status: "upcoming" }),
    ];
    expect(
      trackEditions(rounds, "4", "2027-05-28").map((item) => item.roundId),
    ).toEqual(["b", "a"]);
  });

  it("ranks riders by podiums, then wins", () => {
    const rider = (riderId: string, position: number) => ({
      riderId,
      position,
      fullName: riderId,
      countryCode: null,
      teamName: null,
      finalTime: null,
      finalGapToLeader: null,
    });
    const leaders = podiumLeaders([
      {
        condition: null,
        finishers: null,
        riders: [rider("x", 1), rider("y", 2)],
      },
      {
        condition: null,
        finishers: null,
        riders: [rider("y", 1), rider("x", 3)],
      },
      {
        condition: null,
        finishers: null,
        riders: [rider("y", 2), rider("z", 1)],
      },
      undefined,
    ]);
    expect(leaders.map((item) => [item.name, item.podiums, item.wins])).toEqual(
      [
        ["y", 3, 1],
        ["x", 2, 1],
        ["z", 1, 1],
      ],
    );
  });

  it("splits the time left into countdown parts", () => {
    const now = Date.UTC(2026, 11, 17, 0, 0, 0);
    expect(countdownParts(now + 90_061_000, now)).toEqual({
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
      done: false,
    });
    expect(countdownParts(now - 5_000, now).done).toBe(true);
  });
});

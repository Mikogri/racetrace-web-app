import { describe, expect, it } from "vitest";
import type { TeamStint } from "../api/get-transfers";
import { boardSeasons, buildBoard } from "./transfer-board";

const stint = (
  id: string,
  riderId: string,
  teamId: string,
  validFrom: string,
  validTo: string | null = null,
): TeamStint => ({
  id,
  riderId,
  firstName: "Rider",
  lastName: riderId.toUpperCase(),
  countryCode: null,
  teamId,
  teamName: `Team ${teamId}`,
  teamCode: null,
  validFrom,
  validTo,
});

const stints = [
  stint("1", "a", "t1", "2021-05-01", "2023-12-31"),
  stint("2", "a", "t2", "2024-03-01", "2025-12-31"),
  stint("3", "a", "t3", "2026-03-01"),
  stint("4", "b", "t1", "2021-05-01"),
  stint("5", "c", "t2", "2026-04-01"),
];

describe("transfer board", () => {
  it("offers seasons with arrivals, newest first, without the first recorded one", () => {
    expect(boardSeasons(stints)).toEqual([2026, 2024]);
  });

  it("shows a season's moves with the team each rider left, and new riders from the entry", () => {
    const model = buildBoard(stints, 2026);
    expect(model.moves).toBe(1);
    expect(model.newRiders).toBe(1);
    expect(model.links).toEqual([
      { id: "2-3", riderId: "a", fromStintId: "2", toStintId: "3" },
      { id: "new-5", riderId: "c", fromStintId: null, toStintId: "5" },
    ]);
    const t2 = model.teams.find((team) => team.id === "t2")!;
    expect(t2.rows.map((row) => [row.riderId, row.kind])).toEqual([
      ["a", "out"],
      ["c", "new"],
    ]);
    expect(t2).toMatchObject({ incoming: 1, outgoing: 1 });
    expect(model.teams.some((team) => team.id === "t1")).toBe(false);
  });

  it("joins every period of every rider in the all-seasons view", () => {
    const model = buildBoard(stints, "all");
    expect(model.links.map((link) => link.id)).toEqual(["1-2", "2-3", "new-5"]);
    expect(model.ridersByTeam.get("t1")).toEqual(new Set(["a", "b"]));
  });

  it("groups open periods by team with the team each rider came from", async () => {
    const { currentLineups } = await import("./lineups");
    const lineups = currentLineups(stints);
    expect(lineups.map((team) => [team.id, team.riders.length])).toEqual([
      ["t1", 1],
      ["t2", 1],
      ["t3", 1],
    ]);
    expect(lineups.find((team) => team.id === "t3")!.riders[0]).toMatchObject({
      previousTeam: "Team t2",
    });
  });
});

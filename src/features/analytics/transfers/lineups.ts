import { normalizeDisplayName } from "../../../utils/display-name";
import type { TeamStint } from "../api/get-transfers";
import { riderName } from "./transfer-board";

/** A rider in a team's current line-up, with the team they came from. */
export type LineupRider = {
  stint: TeamStint;
  previousTeam: string | null;
};

export type Lineup = {
  id: string;
  name: string;
  code: string | null;
  riders: LineupRider[];
};

const teamLabel = (name: string | null) =>
  normalizeDisplayName(name ?? "Unknown team");

/** Current line-ups: every rider's open period, grouped by team, newest arrivals first. */
export function currentLineups(stints: readonly TeamStint[]): Lineup[] {
  const previous = new Map<string, TeamStint>();
  const lineups = new Map<string, Lineup>();
  const ordered = [...stints].sort(
    (a, b) =>
      a.riderId.localeCompare(b.riderId) ||
      a.validFrom.localeCompare(b.validFrom),
  );
  for (const stint of ordered) {
    const before = previous.get(stint.riderId);
    previous.set(stint.riderId, stint);
    if (stint.validTo) continue;
    const lineup = lineups.get(stint.teamId) ?? {
      id: stint.teamId,
      name: teamLabel(stint.teamName),
      code: stint.teamCode,
      riders: [],
    };
    lineup.riders.push({
      stint,
      previousTeam: before ? teamLabel(before.teamName) : null,
    });
    lineups.set(stint.teamId, lineup);
  }
  for (const lineup of lineups.values()) {
    lineup.riders.sort(
      (a, b) =>
        b.stint.validFrom.localeCompare(a.stint.validFrom) ||
        riderName(a.stint).localeCompare(riderName(b.stint)),
    );
  }
  return [...lineups.values()].sort(
    (a, b) => b.riders.length - a.riders.length || a.name.localeCompare(b.name),
  );
}

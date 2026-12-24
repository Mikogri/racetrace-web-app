import { normalizeDisplayName } from "../../../utils/display-name";
import type { TeamStint } from "../api/get-transfers";

export type BoardScope = "all" | number;

export type BoardRow = {
  stintId: string;
  riderId: string;
  name: string;
  countryCode: string | null;
  /** "new" first team, "in" joined from another team, "out" left in this season, "stay" otherwise. */
  kind: "new" | "in" | "out" | "stay";
  validFrom: string;
  validTo: string | null;
};

export type BoardTeam = {
  id: string;
  name: string;
  code: string | null;
  rows: BoardRow[];
  /** The team's first event on the board, for the timeline. */
  date: string;
  incoming: number;
  outgoing: number;
};

export type BoardLink = {
  id: string;
  riderId: string;
  /** null: a new rider, who enters the team on a short line from nowhere. */
  fromStintId: string | null;
  toStintId: string;
};

export type BoardModel = {
  teams: BoardTeam[];
  links: BoardLink[];
  /** Riders' team ids, for highlighting every path that passes through a team. */
  ridersByTeam: Map<string, Set<string>>;
  moves: number;
  newRiders: number;
};

/** When a row happened on the board: an exit at its leaving date, anything else at its start. */
export function rowDate(row: Pick<BoardRow, "kind" | "validFrom" | "validTo">) {
  return row.kind === "out" ? (row.validTo ?? row.validFrom) : row.validFrom;
}

const year = (date: string) => Number(date.slice(0, 4));

export function riderName(stint: Pick<TeamStint, "firstName" | "lastName">) {
  const name = [stint.firstName, stint.lastName].filter(Boolean).join(" ");
  return name ? normalizeDisplayName(name) : "Unknown rider";
}

/** Seasons that have arrivals, newest first; the first recorded season is only the starting line-up. */
export function boardSeasons(stints: readonly TeamStint[]) {
  const years = [...new Set(stints.map((stint) => year(stint.validFrom)))].sort(
    (a, b) => b - a,
  );
  return years.slice(0, -1);
}

function byRider(stints: readonly TeamStint[]) {
  const riders = new Map<string, TeamStint[]>();
  for (const stint of stints) {
    const list = riders.get(stint.riderId) ?? [];
    list.push(stint);
    riders.set(stint.riderId, list);
  }
  for (const list of riders.values()) {
    list.sort((a, b) => a.validFrom.localeCompare(b.validFrom));
  }
  return riders;
}

/**
 * Builds the board for one season (every arrival in it, with the team each rider came from) or for
 * all seasons (every period of every rider). Consecutive periods of a rider are joined by a link;
 * a rider's first period after the first recorded season is an arrival with no team before it.
 */
export function buildBoard(
  stints: readonly TeamStint[],
  scope: BoardScope,
): BoardModel {
  const firstYear = Math.min(...stints.map((stint) => year(stint.validFrom)));
  const shown = new Map<string, BoardRow["kind"]>();
  const links: BoardLink[] = [];
  let moves = 0;
  let newRiders = 0;

  for (const [riderId, list] of byRider(stints)) {
    list.forEach((stint, index) => {
      const arrives = scope === "all" || year(stint.validFrom) === scope;
      if (!arrives) return;
      const previous = index > 0 ? list[index - 1]! : null;
      if (previous) {
        shown.set(
          previous.id,
          shown.get(previous.id) ?? (scope === "all" ? "stay" : "out"),
        );
        shown.set(stint.id, "in");
        links.push({
          id: `${previous.id}-${stint.id}`,
          riderId,
          fromStintId: previous.id,
          toStintId: stint.id,
        });
        moves += 1;
      } else if (year(stint.validFrom) > firstYear) {
        shown.set(stint.id, "new");
        links.push({
          id: `new-${stint.id}`,
          riderId,
          fromStintId: null,
          toStintId: stint.id,
        });
        newRiders += 1;
      } else if (scope === "all") {
        shown.set(stint.id, "stay");
      }
    });
  }

  const teams = new Map<string, BoardTeam>();
  const ridersByTeam = new Map<string, Set<string>>();
  for (const stint of stints) {
    const kind = shown.get(stint.id);
    if (!kind) continue;
    const team = teams.get(stint.teamId) ?? {
      id: stint.teamId,
      name: stint.teamName ?? "Unknown team",
      code: stint.teamCode,
      rows: [],
      date: "",
      incoming: 0,
      outgoing: 0,
    };
    team.rows.push({
      stintId: stint.id,
      riderId: stint.riderId,
      name: riderName(stint),
      countryCode: stint.countryCode,
      kind,
      validFrom: stint.validFrom,
      validTo: stint.validTo,
    });
    teams.set(stint.teamId, team);
    const riders = ridersByTeam.get(stint.teamId) ?? new Set<string>();
    riders.add(stint.riderId);
    ridersByTeam.set(stint.teamId, riders);
  }

  const teamOfStint = new Map(stints.map((stint) => [stint.id, stint.teamId]));
  for (const link of links) {
    teams.get(teamOfStint.get(link.toStintId)!)!.incoming += 1;
    if (link.fromStintId) {
      teams.get(teamOfStint.get(link.fromStintId)!)!.outgoing += 1;
    }
  }

  // Rows run in time order: each row at the date it happened (an exit at its leaving date).
  for (const team of teams.values()) {
    team.rows.sort(
      (a, b) =>
        rowDate(a).localeCompare(rowDate(b)) || a.name.localeCompare(b.name),
    );
    team.date = team.rows[0] ? rowDate(team.rows[0]) : "";
  }

  return {
    teams: [...teams.values()],
    links,
    ridersByTeam,
    moves,
    newRiders,
  };
}

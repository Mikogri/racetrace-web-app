import { countryIsoNumeric } from "../../utils/country-iso";
import type {
  Championship,
  InsightRound,
  SectorImpactCell,
} from "./api/get-season-insights";

export type SectorMetric = "time" | "relative" | "position";

/** The five impact levels of the Sector Impact Map, lowest first (colours in the CSS). */
export const impactLevels = [
  "Very Low",
  "Low",
  "Moderate",
  "High",
  "Very High",
] as const;

export function metricValue(
  cell: SectorImpactCell,
  metric: SectorMetric,
): number | null {
  if (metric === "relative") return cell.relativeImpact;
  if (metric === "position") return cell.positionImpact;
  return cell.impact;
}

export function formatMetric(value: number, metric: SectorMetric): string {
  if (metric === "relative") return `${value.toFixed(1)}%`;
  if (metric === "position") return value.toFixed(2);
  return `${value.toFixed(2)} s`;
}

function quantile(sorted: readonly number[], q: number): number {
  const rank = q * (sorted.length - 1);
  const lower = Math.floor(rank);
  const upper = Math.ceil(rank);
  return sorted[lower]! + (sorted[upper]! - sorted[lower]!) * (rank - lower);
}

/**
 * One colour scale for the whole season, from quantiles of every shown sector's value: Very Low
 * only for the lowest 8%, then about a quarter each for Low, Moderate and High, and the top 20%
 * Very High, whatever the metric's units.
 */
export function impactScale(values: readonly number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  return [0.08, 0.32, 0.56, 0.8].map((q) => quantile(sorted, q));
}

export function impactLevel(value: number, scale: readonly number[]): number {
  if (scale.length === 0) return 0;
  const level = scale.findIndex((threshold) => value < threshold);
  return level === -1 ? scale.length : level;
}

export type SectorMapRow = {
  round: InsightRound;
  /** One slot per column, in the order of `columns`. */
  cells: Array<SectorImpactCell | null>;
};

export type SectorMapColumn = { session: string; sector: number };

/**
 * Sector Impact Map of every session at once, column by sector: S1 of the final, then S1 of each
 * other session in the given order, then S2 and so on, for every sector a session had in the
 * given rounds. Rounds without any of them are dropped; a missing sector keeps its slot.
 */
export function sectorMap(
  rounds: readonly InsightRound[],
  cells: readonly SectorImpactCell[],
  sessions: readonly string[],
) {
  // Sessions and sectors count only in the rounds shown.
  const shown = new Set(rounds.map((round) => round.roundId));
  const own = cells.filter((cell) => shown.has(cell.roundId));
  const sectorsOf = new Map(
    sessions.map((session) => [
      session,
      Math.max(
        0,
        ...own
          .filter((cell) => cell.session === session)
          .map((cell) => cell.sectorIndex),
      ),
    ]),
  );
  const sectors = Math.max(0, ...sectorsOf.values());
  const columns: SectorMapColumn[] = Array.from(
    { length: sectors },
    (_, index) => index + 1,
  ).flatMap((sector) =>
    sessions
      .filter((session) => (sectorsOf.get(session) ?? 0) >= sector)
      .map((session) => ({ session, sector })),
  );
  const rows: SectorMapRow[] = rounds
    .map((round) => ({
      round,
      cells: columns.map(
        (column) =>
          own.find(
            (cell) =>
              cell.roundId === round.roundId &&
              cell.session === column.session &&
              cell.sectorIndex === column.sector,
          ) ?? null,
      ),
    }))
    .filter((row) => row.cells.some(Boolean));
  return { columns, rows };
}

export function sectorExtremes(
  cells: readonly SectorImpactCell[],
  metric: SectorMetric,
) {
  const valued = cells
    .map((cell) => ({ cell, value: metricValue(cell, metric) }))
    .filter(
      (item): item is { cell: SectorImpactCell; value: number } =>
        item.value != null,
    );
  if (valued.length === 0) return null;
  const sorted = [...valued].sort((a, b) => b.value - a.value);
  return { highest: sorted[0]!, lowest: sorted.at(-1)! };
}

export function roundLabel(round: InsightRound | undefined): string {
  if (!round) return "--";
  if (round.levelCode === "world_championship") return "WCH";
  return round.roundNumber == null ? "--" : `R${round.roundNumber}`;
}

export type BattleRider = {
  riderId: string;
  name: string;
  position: number;
  total: number;
  champion: boolean;
  worldChampion: boolean;
  eliminatedAfter: InsightRound | null;
};

/**
 * Chart rows for the top riders of a championship: one row per round of its calendar with each
 * rider's running total. A rider's line is solid while they can still win (`riderId`) and dashed
 * once they cannot (`riderId:out`); both carry the elimination round so the lines meet. Riders in
 * `alsoShown` (the world champion) join after the top riders wherever they finished.
 */
export function battleChart(
  championship: Championship,
  rounds: readonly InsightRound[],
  top = 5,
  alsoShown: readonly string[] = [],
) {
  const byId = new Map(rounds.map((round) => [round.roundId, round]));
  const riders = [
    ...championship.riders.slice(0, top),
    ...championship.riders
      .slice(top)
      .filter((rider) => alsoShown.includes(rider.riderId)),
  ];
  const calendar = championship.roundIds
    .map((id) => byId.get(id))
    .filter((round): round is InsightRound => Boolean(round));
  const rows = calendar.map((round) => {
    const row: Record<string, number | string | null> = {
      roundId: round.roundId,
      label: roundLabel(round),
    };
    for (const rider of riders) {
      const stepIndex = rider.steps.findIndex(
        (step) => step.roundId === round.roundId,
      );
      const total = stepIndex === -1 ? null : rider.steps[stepIndex]!.total;
      const outIndex = rider.eliminatedAfterRoundId
        ? rider.steps.findIndex(
            (step) => step.roundId === rider.eliminatedAfterRoundId,
          )
        : -1;
      const alive = outIndex === -1 || stepIndex <= outIndex;
      const out = outIndex !== -1 && stepIndex >= outIndex;
      row[rider.riderId] = alive ? total : null;
      row[`${rider.riderId}:out`] = out ? total : null;
    }
    return row;
  });
  const battleRiders: BattleRider[] = riders.map((rider) => ({
    riderId: rider.riderId,
    name: rider.name,
    position: rider.position,
    total: rider.total,
    champion: championship.championRiderId === rider.riderId,
    worldChampion: alsoShown.includes(rider.riderId),
    eliminatedAfter: rider.eliminatedAfterRoundId
      ? (byId.get(rider.eliminatedAfterRoundId) ?? null)
      : null,
  }));
  return {
    rows,
    riders: battleRiders,
    clinchedAfter: championship.clinchedAfterRoundId
      ? (byId.get(championship.clinchedAfterRoundId) ?? null)
      : null,
    lastRoundId: calendar.at(-1)?.roundId ?? null,
  };
}

export const spreadSlots = ["Winner", "P3", "Top 1/6", "Top 1/3", "Top 2/3"];

export type SpreadSlot = {
  slot: string;
  average: number | null;
  min: { gap: number; roundId: string } | null;
  max: { gap: number; roundId: string } | null;
  rounds: number;
};

/**
 * Field Spread of the whole season as one line: the average gap to the winner at each threshold
 * of every final. The API's thresholds (P3, then a sixth, a third and two thirds of the classified
 * field) differ by field size, so each point goes to its slot; the closest and widest round of
 * each slot come along for the tooltip.
 */
export function spreadSummary(
  spreads: ReadonlyArray<{
    roundId: string;
    spread: {
      fieldSize: number;
      points: ReadonlyArray<{ position: number; gapToLeader: number }>;
    };
  }>,
): SpreadSlot[] {
  const gaps: Array<Array<{ gap: number; roundId: string }>> = spreadSlots.map(
    () => [],
  );
  for (const { roundId, spread } of spreads) {
    gaps[0]!.push({ gap: 0, roundId });
    const targets = [
      3,
      ...[1 / 6, 1 / 3, 2 / 3].map((share) =>
        Math.round(spread.fieldSize * share),
      ),
    ];
    for (const point of spread.points) {
      const slot = targets.indexOf(point.position);
      if (slot !== -1)
        gaps[slot + 1]!.push({ gap: point.gapToLeader, roundId });
    }
  }
  return spreadSlots.map((slot, index) => {
    const items = [...gaps[index]!].sort((a, b) => a.gap - b.gap);
    return {
      slot,
      average: items.length
        ? Math.round(
            (items.reduce((sum, item) => sum + item.gap, 0) / items.length) *
              1000,
          ) / 1000
        : null,
      min: items[0] ?? null,
      max: items.at(-1) ?? null,
      rounds: items.length,
    };
  });
}

/** The biggest climbs and drops from the pre-final to the final, largest climb first. */
export function swingBars<T extends { change: number }>(
  swings: readonly T[],
  each = 8,
): T[] {
  const up = swings
    .filter((swing) => swing.change > 0)
    .sort((a, b) => b.change - a.change)
    .slice(0, each);
  const down = swings
    .filter((swing) => swing.change < 0)
    .sort((a, b) => b.change - a.change)
    .slice(-each);
  return [...up, ...down];
}

export type LeadRow = {
  roundId: string;
  label: string;
  /** Points over the rider second after this round (negative while behind). */
  lead: number;
  /** Points scored in this round: the change in the total from the round before. */
  gained: number;
  /** The winner's total after this round and the second rider's. */
  total: number;
  secondTotal: number;
  /** Floating bars on the points axis: second's total to the winner's, and the total before
   * the round to the total after it. Both climb with the season. */
  leadBar: [number, number];
  gainedBar: [number, number];
  /** The most the round could give: the total before it plus its points on offer. */
  high: number;
  /** The total before the round to `high`, the candle's wick; its body is `gainedBar`. */
  candle: [number, number];
  /** Moving average of the winner's total over this round and up to the two before it. */
  average: number;
};

/**
 * The championship winner (or its leader while it runs) round by round, on the points axis: their
 * margin over the rider second after each completed round (a bar from second's total to theirs)
 * and the points they scored in it (a bar from their total before the round to after it), so each
 * pair of bars sits higher round by round.
 */
/** Rounds in the champion chart's moving average, as an MA line on a trading chart. */
export const averageRounds = 3;

export function leadBars(
  championship: Championship,
  rounds: readonly InsightRound[],
): { riderId: string; name: string; rows: LeadRow[] } | null {
  const leaderId =
    championship.championRiderId ?? championship.riders[0]?.riderId;
  const leader = championship.riders.find(
    (rider) => rider.riderId === leaderId,
  );
  if (!leader) return null;
  const completed = new Set(
    rounds.filter((round) => round.completed).map((round) => round.roundId),
  );
  const byId = new Map(rounds.map((round) => [round.roundId, round]));
  const offered = new Map(
    championship.maxPoints.map((item) => [item.roundId, item.points]),
  );
  const totalAfter = (
    rider: Championship["riders"][number],
    index: number,
  ): number => {
    let total = 0;
    for (const roundId of championship.roundIds.slice(0, index + 1)) {
      const step = rider.steps.find((item) => item.roundId === roundId);
      if (step) total = step.total;
    }
    return total;
  };
  const rows: LeadRow[] = [];
  championship.roundIds.forEach((roundId, index) => {
    const round = byId.get(roundId);
    if (!round || !completed.has(roundId)) return;
    const own = totalAfter(leader, index);
    const second = Math.max(
      0,
      ...championship.riders
        .filter((rider) => rider.riderId !== leader.riderId)
        .map((rider) => totalAfter(rider, index)),
    );
    const before = index === 0 ? 0 : totalAfter(leader, index - 1);
    rows.push({
      roundId,
      label: roundLabel(round),
      lead: own - second,
      gained: own - before,
      total: own,
      secondTotal: second,
      leadBar: [Math.min(own, second), Math.max(own, second)],
      gainedBar: [before, own],
      high: Math.max(own, before + (offered.get(roundId) ?? 0)),
      candle: [before, Math.max(own, before + (offered.get(roundId) ?? 0))],
      average: 0,
    });
  });
  rows.forEach((row, index) => {
    const window = rows.slice(
      Math.max(0, index - averageRounds + 1),
      index + 1,
    );
    row.average =
      window.reduce((sum, item) => sum + item.total, 0) / window.length;
  });
  return { riderId: leader.riderId, name: leader.name, rows };
}

export type CountryPoints = {
  /** The ISO numeric code of the country's map shape, or null (neutral athletes). */
  iso: string | null;
  /** The country code its riders carry (the first one seen when two spellings meet). */
  code: string;
  points: number;
  riders: number;
  best: { riderId: string; name: string; total: number };
};

/**
 * The championship's points by country, from the API's totals over the whole standings; two
 * spellings of one country (GER and DEU) are counted together. The most points first.
 */
export function countryPoints(championship: Championship): CountryPoints[] {
  const byCountry = new Map<string, CountryPoints>();
  for (const item of championship.countries) {
    const code = item.countryCode.trim().toUpperCase();
    if (!code || item.points <= 0) continue;
    const iso = countryIsoNumeric(code);
    const key = iso ?? code;
    const best = {
      riderId: item.bestRiderId,
      name: item.bestName,
      total: item.bestTotal,
    };
    const entry = byCountry.get(key);
    if (!entry) {
      byCountry.set(key, {
        iso,
        code,
        points: item.points,
        riders: item.riders,
        best,
      });
      continue;
    }
    entry.points += item.points;
    entry.riders += item.riders;
    if (best.total > entry.best.total) entry.best = best;
  }
  return [...byCountry.values()].sort(
    (a, b) => b.points - a.points || a.code.localeCompare(b.code),
  );
}

/**
 * Share of the hot colour (green) in a country's fill, 0–100: a power curve of the share of the
 * leading country's points (exponent 0.4), so the scale leans to green and small totals still show.
 */
export const heatExponent = 0.4;

export function heat(points: number, max: number): number {
  if (max <= 0 || points <= 0) return 0;
  return Math.round(100 * Math.min(points / max, 1) ** heatExponent);
}

/**
 * The colour of a `heat` (0–100) on the map's scale: deep red to red for the weakest countries,
 * then green from dark to bright, so most countries read as green and differ clearly in lightness.
 */
const heatStops: readonly [number, [number, number, number]][] = [
  [0, [110, 22, 32]],
  [30, [214, 64, 58]],
  [45, [30, 104, 56]],
  [100, [110, 255, 150]],
];

export function heatColor(value: number): string {
  const share = Math.min(Math.max(value, 0), 100);
  const upper = heatStops.findIndex(([stop]) => stop >= share);
  const [to, high] = heatStops[Math.max(upper, 1)]!;
  const [from, low] = heatStops[Math.max(upper, 1) - 1]!;
  const ratio = to === from ? 0 : (share - from) / (to - from);
  const channels = low.map((channel, index) =>
    Math.round(channel + (high[index]! - channel) * ratio),
  );
  return `rgb(${channels.join(" ")})`;
}

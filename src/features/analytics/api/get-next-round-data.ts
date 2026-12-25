import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from "@tanstack/react-query";
import type { ApiSchema, AssertApiContract } from "../../../types/api-contract";
import { z } from "zod";
import { apiClient } from "../../../lib/api-client";
import {
  entityIdSchema,
  nullableNumberSchema,
  nullableStringSchema,
} from "../../../lib/validation";

import { roundSummarySchema } from "./get-round-profile";

const STALE_TIME = 30 * 60 * 1000;
const nextRoundSchema = z.object({
  nextRound: roundSummarySchema.nullable(),
  lastCompletedRound: roundSummarySchema.nullable(),
  calendar: z.array(roundSummarySchema),
  waitSince: nullableStringSchema,
  requestedRoundsCount: z.number().int(),
});
export type NextRoundContext = z.infer<typeof nextRoundSchema>;
export function nextRoundOptions(season: number) {
  return queryOptions({
    queryKey: ["next-round", "context", season] as const,
    staleTime: 60_000,
    queryFn: ({ signal }) =>
      apiClient.get(`/api/v1/seasons/${season}/next-round`, nextRoundSchema, {
        signal,
      }),
  });
}

export type NextRoundWireContract = AssertApiContract<
  ApiSchema<"NextRoundContextDto"> extends z.input<typeof nextRoundSchema>
    ? true
    : false
>;
const seasonRoundSchema = z.object({
  roundId: entityIdSchema,
  season: z.number().int(),
  roundNumber: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? null),
  startDate: nullableStringSchema,
  endDate: nullableStringSchema,
  status: z.string(),
  trackId: entityIdSchema.nullish().transform((value) => value ?? null),
  trackName: nullableStringSchema,
  venueName: nullableStringSchema,
  countryCode: nullableStringSchema,
  competitionClassCode: nullableStringSchema,
  competitionClassName: nullableStringSchema,
});

export type SeasonRound = z.infer<typeof seasonRoundSchema>;

const podiumSchema = z.object({
  session: z
    .object({
      condition: z
        .object({ name: nullableStringSchema })
        .nullish()
        .transform((value) => value ?? null),
      completedRidersCount: nullableNumberSchema,
    })
    .nullish()
    .transform((value) => value ?? null),
  items: z.array(
    z.object({
      position: z
        .number()
        .int()
        .nullish()
        .transform((value) => value ?? null),
      riderId: entityIdSchema.nullish().transform((value) => value ?? null),
      fullName: nullableStringSchema,
      countryCode: nullableStringSchema,
      teamName: nullableStringSchema,
      finalTime: nullableNumberSchema,
      finalGapToLeader: nullableNumberSchema,
    }),
  ),
});

export type FinalPodium = {
  condition: string | null;
  finishers: number | null;
  riders: z.infer<typeof podiumSchema>["items"];
};

const nextRoundKeys = {
  trackHistory: (trackId: string, category: string) =>
    ["next-round", "track-history", trackId, category] as const,
};

export function sortByDate(rounds: readonly SeasonRound[]) {
  return [...rounds].sort((a, b) =>
    (a.startDate ?? "").localeCompare(b.startDate ?? ""),
  );
}

/**
 * The latest completed round on the same track before `before`, searched in the given seasons'
 * calendars (newest first).
 */
export function previousEdition(
  rounds: readonly SeasonRound[],
  trackId: string | null,
  before: string | null,
) {
  if (trackId == null) return null;
  return (
    sortByDate(rounds)
      .reverse()
      .find(
        (round) =>
          round.trackId === trackId &&
          round.status === "completed" &&
          (before == null || (round.startDate ?? "") < before),
      ) ?? null
  );
}

function toPodium(final: z.infer<typeof podiumSchema>): FinalPodium {
  return {
    condition: final.session?.condition?.name ?? null,
    finishers: final.session?.completedRidersCount ?? null,
    riders: final.items
      .filter((row) => row.position != null && row.position <= 3)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
  };
}

const trackHistorySchema = z.object({
  items: z.array(
    z.object({
      round: seasonRoundSchema,
      final: podiumSchema.nullish().transform((value) => value ?? null),
    }),
  ),
});

/**
 * The round's track history in one request (`/rounds/track-history`): the completed rounds on
 * the track before this one, newest first, and the podium, conditions and finishers of each
 * final in the category (`undefined` where the category raced no final there).
 */
export function trackHistoryOptions(
  round: { trackId: string | null },
  category: string,
) {
  return queryOptions({
    enabled: round.trackId != null,
    staleTime: STALE_TIME,
    queryKey: nextRoundKeys.trackHistory(round.trackId ?? "", category),
    // A category switch keeps the previous history on screen until the new one arrives.
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) =>
      (
        await apiClient.get(
          "/api/v1/rounds/track-history",
          trackHistorySchema,
          {
            signal,
            query: { trackId: round.trackId ?? "", category },
          },
        )
      ).items,
  });
}
export function useTrackHistory(
  round: { trackId: string | null; startDate: string | null },
  category: string,
) {
  const query = useQuery(trackHistoryOptions(round, category));
  const items = query.data ?? [];
  const finals = new Map(
    items.map((item) => [item.round.roundId, item.final] as const),
  );
  const editions = trackEditions(
    items.map((item) => item.round),
    round.trackId,
    round.startDate,
  );
  return {
    editions,
    podiums: editions.map((edition) => {
      const final = finals.get(edition.roundId);
      return final ? toPodium(final) : undefined;
    }),
    isPending: round.trackId != null && query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
  };
}

/** Completed rounds on a track before a date, newest first. */
export function trackEditions(
  rounds: readonly SeasonRound[],
  trackId: string | null,
  before: string | null,
) {
  if (trackId == null) return [];
  const seen = new Set<string>();
  return sortByDate(rounds)
    .reverse()
    .filter((round) => {
      if (seen.has(round.roundId)) return false;
      seen.add(round.roundId);
      return (
        round.trackId === trackId &&
        round.status === "completed" &&
        (before == null || (round.startDate ?? "") < before)
      );
    });
}

/** Riders with the most podiums across the given podiums, best first (ties: more wins). */
export function podiumLeaders(podiums: readonly (FinalPodium | undefined)[]) {
  const tally = new Map<
    string,
    { riderId: string | null; name: string; podiums: number; wins: number }
  >();
  for (const podium of podiums) {
    for (const rider of podium?.riders ?? []) {
      const key = rider.riderId ?? rider.fullName ?? "";
      if (!key) continue;
      const entry = tally.get(key) ?? {
        riderId: rider.riderId,
        name: rider.fullName ?? "--",
        podiums: 0,
        wins: 0,
      };
      entry.podiums += 1;
      if (rider.position === 1) entry.wins += 1;
      tally.set(key, entry);
    }
  }
  return [...tally.values()].sort(
    (a, b) => b.podiums - a.podiums || b.wins - a.wins,
  );
}

/** Time left until `target`, split for a countdown; zero once it has passed. */
export function countdownParts(target: number, now: number) {
  const left = Math.max(0, Math.floor((target - now) / 1000));
  return {
    days: Math.floor(left / 86_400),
    hours: Math.floor((left % 86_400) / 3_600),
    minutes: Math.floor((left % 3_600) / 60),
    seconds: left % 60,
    done: left === 0,
  };
}

/** Whole days from `today` until the round starts (0 on the day, negative once it has begun). */
export function daysUntil(startDate: string | null, today = new Date()) {
  if (!startDate) return null;
  const start = Date.parse(`${startDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(start)) return null;
  const now = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  return Math.round((start - now) / 86_400_000);
}

/** 00:00 UTC of the round's first day, or NaN while no date is set. */
export function roundStart(startDate: string | null) {
  return startDate
    ? Date.parse(`${startDate.slice(0, 10)}T00:00:00Z`)
    : Number.NaN;
}

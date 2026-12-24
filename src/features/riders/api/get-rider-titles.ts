import { useQueries, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../../lib/api-client";
import { entityIdSchema, nullableStringSchema } from "../../../lib/validation";
import { continentOf } from "../../../utils/continents";
import { riderQueryKeys } from "./rider-query-keys";

const STALE_TIME = 60 * 60 * 1000;

/** Titles decided by one championship round, most prestigious first. */
export const riderTitleKinds = ["world", "continental", "national"] as const;
type RoundTitleKind = (typeof riderTitleKinds)[number];
/**
 * Every title a rider can hold: the round titles plus the World Cup overall ("world_cup"), which
 * ranks between the world and continental titles.
 */
export type RiderTitleKind = RoundTitleKind | "world_cup";
const titleOrder: readonly RiderTitleKind[] = [
  "world",
  "world_cup",
  "continental",
  "national",
];

/** The World Cup overall title as the season insights name it. */
const worldCupTitle = "World Cup Champion";

/** Competition class code of the championship behind each title. */
const titleClassCodes: Record<RoundTitleKind, readonly string[]> = {
  world: ["world_championship", "wch"],
  continental: ["continental_championship"],
  national: ["national_championship"],
};

export type RiderTitle = {
  kind: RiderTitleKind;
  /** The round that decided the title; null for the World Cup overall. */
  roundId: string | null;
  season: number;
  category: string;
};

const roundsSchema = z.object({
  items: z.array(
    z.object({
      roundId: entityIdSchema,
      season: z.number().int(),
      status: z.string(),
      startDate: nullableStringSchema,
      countryCode: nullableStringSchema,
      competitionClassCode: nullableStringSchema,
    }),
  ),
});

type ChampionshipRound = z.infer<typeof roundsSchema>["items"][number] & {
  kind: RoundTitleKind;
};

const seasonChampionsSchema = z.object({
  champions: z.array(
    z.object({ riderId: entityIdSchema, title: z.string(), kind: z.string() }),
  ),
});

const finalResultsSchema = z.object({
  items: z.array(
    z.object({
      riderId: entityIdSchema.nullish().transform((value) => value ?? null),
      position: z
        .number()
        .int()
        .nullish()
        .transform((value) => value ?? null),
    }),
  ),
});

function titleKindOf(classCode: string | null) {
  const code = classCode?.toLowerCase() ?? "";
  return riderTitleKinds.find((kind) => titleClassCodes[kind].includes(code));
}

/**
 * The current World Cup overall champion of a category: the winner of this season's World Cup once
 * it is complete, otherwise of last season's (from the season insights, which name a series
 * champion only when its championship is complete).
 */
function useWorldCupChampion(category: string | null | undefined) {
  return useQuery({
    queryKey: [...riderQueryKeys.all, "world-cup-champion", category] as const,
    enabled: Boolean(category),
    staleTime: STALE_TIME,
    queryFn: async ({ signal }) => {
      const season = new Date().getFullYear();
      for (const value of [season, season - 1]) {
        const insights = await apiClient.get(
          "/api/v1/analytics/season-insights",
          seasonChampionsSchema,
          { signal, query: { season: value, category } },
        );
        const champion = insights.champions.find(
          (item) =>
            item.kind === "series_champion" && item.title === worldCupTitle,
        );
        if (champion) return { riderId: champion.riderId, season: value };
      }
      return null;
    },
  });
}

/** Completed championship rounds of this and the previous season, newest first. */
function useChampionshipRounds() {
  return useQuery({
    queryKey: [...riderQueryKeys.all, "championship-rounds"] as const,
    staleTime: STALE_TIME,
    queryFn: async ({ signal }) => {
      const season = new Date().getFullYear();
      const responses = await Promise.all(
        [season, season - 1].map((value) =>
          apiClient.get("/api/v1/rounds", roundsSchema, {
            signal,
            query: { season: value, page: 1, pageSize: 100 },
          }),
        ),
      );
      return responses
        .flatMap((response) => response.items)
        .flatMap((round): ChampionshipRound[] => {
          const kind = titleKindOf(round.competitionClassCode);
          return kind && round.status === "completed"
            ? [{ ...round, kind }]
            : [];
        })
        .sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""));
    },
  });
}

/**
 * The championship that decides each current title for this rider: the latest world championships,
 * the latest championships of the rider's continent (by the host country) and the latest national
 * championships held in the rider's country.
 */
function currentChampionships(
  rounds: ChampionshipRound[],
  countryCode: string | null | undefined,
) {
  const country = countryCode?.toUpperCase() ?? null;
  const continent = continentOf(country);
  const matches: Record<RoundTitleKind, (round: ChampionshipRound) => boolean> =
    {
      world: () => true,
      continental: (round) =>
        continent !== null && continentOf(round.countryCode) === continent,
      national: (round) =>
        country !== null && round.countryCode?.toUpperCase() === country,
    };
  return riderTitleKinds.flatMap((kind) => {
    const round = rounds.find(
      (candidate) => candidate.kind === kind && matches[kind](candidate),
    );
    return round ? [round] : [];
  });
}

/**
 * Current championship titles of a rider in their category, most prestigious first. A rider holds a
 * title when they won the final of the latest edition of that championship. Winners are cached per
 * round and category, so every rider profile shares the same few requests. `isPending` stays true
 * until every title is settled (a failed request counts as settled, without the title), so callers
 * can hold back title-dependent visuals instead of flashing the regular ones first.
 */
export function useRiderTitles(rider: {
  riderId: string | null | undefined;
  category: string | null | undefined;
  countryCode: string | null | undefined;
}): { titles: RiderTitle[]; isPending: boolean } {
  const rounds = useChampionshipRounds();
  const enabled = Boolean(rider.riderId && rider.category);
  const worldCup = useWorldCupChampion(enabled ? rider.category : null);
  const championships = enabled
    ? currentChampionships(rounds.data ?? [], rider.countryCode)
    : [];
  const winners = useQueries({
    queries: championships.map((round) => ({
      queryKey: [
        ...riderQueryKeys.all,
        "championship-winner",
        round.roundId,
        rider.category,
      ] as const,
      staleTime: STALE_TIME,
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        const results = await apiClient.get(
          `/api/v1/rounds/${encodeURIComponent(round.roundId)}/results`,
          finalResultsSchema,
          {
            signal,
            query: {
              category: rider.category,
              sessionType: "final",
              page: 1,
              pageSize: 5,
            },
          },
        );
        return (
          results.items.find((row) => row.position === 1 && row.riderId)
            ?.riderId ?? null
        );
      },
    })),
  });
  const roundTitles: RiderTitle[] = championships.flatMap((round, index) =>
    winners[index]?.data != null && winners[index]?.data === rider.riderId
      ? [
          {
            kind: round.kind,
            roundId: round.roundId,
            season: round.season,
            category: rider.category ?? "",
          },
        ]
      : [],
  );
  const worldCupTitles: RiderTitle[] =
    worldCup.data && worldCup.data.riderId === rider.riderId
      ? [
          {
            kind: "world_cup",
            roundId: null,
            season: worldCup.data.season,
            category: rider.category ?? "",
          },
        ]
      : [];
  const titles = [...roundTitles, ...worldCupTitles].sort(
    (a, b) => titleOrder.indexOf(a.kind) - titleOrder.indexOf(b.kind),
  );
  return {
    titles,
    isPending:
      enabled &&
      (rounds.isPending ||
        worldCup.isPending ||
        winners.some((winner) => winner.isPending)),
  };
}

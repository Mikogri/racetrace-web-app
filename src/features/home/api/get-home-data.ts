import type { ApiSchema, AssertApiContract } from "../../../types/api-contract";
import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../../lib/api-client";
import { nullableNumberSchema } from "../../../lib/validation";
import { homeQueryKeys } from "./home-query-keys";
import {
  riderIdentitySchema,
  roundSummarySchema as homeRoundSchema,
  type RoundProfile,
} from "../../analytics/api/get-round-profile";
export {
  useRoundProfile,
  roundSummarySchema as homeRoundSchema,
  type RoundProfile,
} from "../../analytics/api/get-round-profile";

const seasonProgressSchema = z.object({
  roundsCount: z.number().int(),
  completedRoundsCount: z.number().int(),
  finalWinnersCount: z.number().int(),
  categoriesCount: z.number().int(),
});

const seasonOverviewSchema = z.object({
  season: z.number().int(),
  nextRound: homeRoundSchema.nullable(),
  lastCompletedRound: homeRoundSchema.nullable(),
  progress: seasonProgressSchema,
});

const predictionSchema = riderIdentitySchema.extend({
  podiumProbability: z.number(),
  winProbability: z.number(),
  potential: nullableNumberSchema,
  risk: nullableNumberSchema,
  predictionScore: z.number(),
  currentSeasonRating: nullableNumberSchema,
  lastTrackPace: nullableNumberSchema,
  previousSeasonRating: nullableNumberSchema,
  confidence: z.number(),
});

const podiumPredictorSchema = z.object({
  season: z.number().int(),
  category: z.string(),
  round: homeRoundSchema.nullable(),
  items: z.array(predictionSchema),
});

export type SeasonOverview = z.infer<typeof seasonOverviewSchema>;
export type HomePrediction = z.infer<typeof podiumPredictorSchema>;

export type HomeSummary = {
  season: number;
  category: string;
  nextRound: SeasonOverview["nextRound"];
  lastCompletedRound: RoundProfile["round"];
  lastRoundResults: Array<
    z.infer<typeof riderIdentitySchema> & {
      resultId: string;
      time: number | null;
      gapToLeader: number | null;
    }
  >;
  seasonTopRated: Array<
    z.infer<typeof riderIdentitySchema> & {
      rating: number;
      pace: number | null;
      consistency: number | null;
      confidence: number;
    }
  >;
  currentStandings: Array<
    z.infer<typeof riderIdentitySchema> & { points: number }
  >;
};

export function useSeasonOverview(
  season: number,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    enabled: options.enabled ?? true,
    staleTime: 60_000,
    queryKey: homeQueryKeys.seasonOverview(season),
    queryFn: ({ signal }) =>
      apiClient.get(
        `/api/v1/seasons/${season}/overview`,
        seasonOverviewSchema,
        { signal },
      ),
  });
}

export function forecastOptions(
  season: number,
  category: string,
  roundId?: string,
) {
  return queryOptions({
    staleTime: 60_000,
    queryKey: [...homeQueryKeys.podiumPredictor(season, category), roundId],
    // A category switch keeps the previous forecast on screen until the new one arrives.
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      apiClient.get("/api/v1/podium-predictor", podiumPredictorSchema, {
        signal,
        query: { season, category, ...(roundId ? { roundId } : {}) },
      }),
  });
}
export function usePodiumPredictor(
  season: number,
  category: string,
  roundId?: string,
) {
  return useQuery(forecastOptions(season, category, roundId));
}
export type SeasonOverviewWireContract = AssertApiContract<
  ApiSchema<"SeasonOverviewResponseDto"> extends z.input<
    typeof seasonOverviewSchema
  >
    ? true
    : false
>;
export type PodiumPredictorWireContract = AssertApiContract<
  ApiSchema<"PodiumPredictionResponseDto"> extends z.input<
    typeof podiumPredictorSchema
  >
    ? true
    : false
>;

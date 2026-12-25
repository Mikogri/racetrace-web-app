import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../../lib/api-client";
import {
  entityIdSchema,
  nullableNumberSchema,
  nullableStringSchema,
} from "../../../lib/validation";
import { seasonInsightsQueryKey } from "./analytics-query-keys";

const nullableIdSchema = entityIdSchema
  .nullish()
  .transform((value) => value ?? null);

const riderSchema = {
  riderId: entityIdSchema,
  name: z.string(),
  countryCode: nullableStringSchema,
};

const spreadPointSchema = z.object({
  position: z.number().int(),
  raceTime: z.number(),
  gapToLeader: z.number(),
  gapPercent: z.number(),
  previousPosition: z.number().int(),
  incrementalSpread: nullableNumberSchema,
  incrementalSpreadPercent: nullableNumberSchema,
});

/** A rider's championship points lost in finals, or the leader's finals for comparison. */
const pointsLostSchema = z.object({
  ...riderSchema,
  total: z.number(),
  seasonPoints: z.number().optional().default(0),
  position: z.number().int().nullish(),
  potentialPosition: z.number().int().nullish(),
  finals: z
    .array(
      z.object({
        roundId: entityIdSchema,
        scored: z.number(),
        lost: z.number(),
      }),
    )
    .optional()
    .default([]),
  incidents: z.array(
    z.object({
      roundId: entityIdSchema,
      split: z.number().int(),
      splitPosition: z.number().int(),
      finalPosition: z.number().int().nullable(),
      status: nullableStringSchema,
      expected: z.number(),
      scored: z.number(),
      lost: z.number(),
    }),
  ),
});

const seasonInsightsSchema = z.object({
  season: z.number().int(),
  category: z.string(),
  rounds: z.array(
    z.object({
      roundId: entityIdSchema,
      roundNumber: z
        .number()
        .int()
        .nullish()
        .transform((value) => value ?? null),
      venue: nullableStringSchema,
      countryCode: nullableStringSchema,
      startDate: nullableStringSchema,
      levelCode: nullableStringSchema,
      levelName: nullableStringSchema,
      completed: z.boolean(),
    }),
  ),
  championships: z.array(
    z.object({
      pointsSystemId: entityIdSchema,
      name: z.string(),
      levelCode: nullableStringSchema,
      roundIds: z.array(entityIdSchema),
      completedRounds: z.number().int(),
      complete: z.boolean(),
      maxPoints: z.array(
        z.object({ roundId: entityIdSchema, points: z.number() }),
      ),
      riders: z.array(
        z.object({
          ...riderSchema,
          position: z.number().int(),
          total: z.number(),
          steps: z.array(
            z.object({
              roundId: entityIdSchema,
              points: z.number(),
              total: z.number(),
            }),
          ),
          eliminatedAfterRoundId: nullableIdSchema,
        }),
      ),
      countries: z
        .array(
          z.object({
            countryCode: z.string(),
            points: z.number(),
            riders: z.number().int(),
            bestRiderId: entityIdSchema,
            bestName: z.string(),
            bestTotal: z.number(),
          }),
        )
        .optional()
        .default([]),
      championRiderId: nullableIdSchema,
      clinchedAfterRoundId: nullableIdSchema,
    }),
  ),
  champions: z.array(
    z.object({
      ...riderSchema,
      title: z.string(),
      kind: z.string(),
      roundId: nullableIdSchema,
    }),
  ),
  peakPerformances: z.array(
    z.object({
      ...riderSchema,
      roundId: entityIdSchema,
      championship: z.string(),
      points: z.number(),
      finalPosition: z
        .number()
        .int()
        .nullish()
        .transform((value) => value ?? null),
      // The rider's season rating from the ranking of the same season and category.
      rating: nullableNumberSchema
        .optional()
        .transform((value) => value ?? null),
    }),
  ),
  fieldSpreads: z.array(
    z.object({
      roundId: entityIdSchema,
      spread: z.object({
        fieldSize: z.number().int(),
        classification: z.string(),
        p10GapPercent: nullableNumberSchema,
        points: z.array(spreadPointSchema),
      }),
    }),
  ),
  competitiveness: z.array(
    z.object({
      roundId: entityIdSchema,
      finishers: z.number().int(),
      winningMargin: nullableNumberSchema,
      top5Gap: nullableNumberSchema,
      top10Gap: nullableNumberSchema,
      top10GapPercent: nullableNumberSchema,
    }),
  ),
  positionSwings: z.array(
    z.object({
      ...riderSchema,
      finals: z.number().int(),
      total: z.number().int(),
      median: z.number(),
    }),
  ),
  sectorImpact: z.object({
    sessions: z.array(z.object({ code: z.string(), label: z.string() })),
    cells: z.array(
      z.object({
        roundId: entityIdSchema,
        session: z.string(),
        sectorIndex: z.number().int(),
        riders: z.number().int(),
        impact: z.number(),
        relativeImpact: z.number(),
        positionImpact: nullableNumberSchema,
      }),
    ),
  }),
  pointsLost: z.array(pointsLostSchema).optional().default([]),
  pointsLostLeader: pointsLostSchema.nullable().optional().default(null),
});

export type SeasonInsights = z.infer<typeof seasonInsightsSchema>;
export type Championship = SeasonInsights["championships"][number];
export type SectorImpactCell = SeasonInsights["sectorImpact"]["cells"][number];
export type InsightRound = SeasonInsights["rounds"][number];
export type PointsLostRider = SeasonInsights["pointsLost"][number];

/** Season Analytics data for one season and category (`/api/v1/analytics/season-insights`). */
export function seasonInsightsOptions(season: number, category: string) {
  return queryOptions({
    staleTime: 5 * 60_000,
    queryKey: seasonInsightsQueryKey(season, category),
    queryFn: ({ signal }) =>
      apiClient.get("/api/v1/analytics/season-insights", seasonInsightsSchema, {
        signal,
        query: { season, category },
      }),
    placeholderData: keepPreviousData,
  });
}
export function useSeasonInsights(season: number, category: string) {
  return useQuery(seasonInsightsOptions(season, category));
}

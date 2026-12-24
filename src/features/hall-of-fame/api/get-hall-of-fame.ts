import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../../lib/api-client";
import { entityIdSchema, nullableStringSchema } from "../../../lib/validation";
import type { HallOfFameInductee } from "../hall-of-fame-content";

const hallOfFameRidersSchema = z.array(
  z.object({
    riderId: entityIdSchema,
    uciId: nullableStringSchema,
    firstName: nullableStringSchema,
    lastName: nullableStringSchema,
    nation: nullableStringSchema,
    gender: nullableStringSchema,
    inductedOn: z.string(),
  }),
);

export type HallOfFameRider = z.infer<typeof hallOfFameRidersSchema>[number];

/** Database riders inducted into the Hall of Fame. */
export function useHallOfFameRiders() {
  return useQuery({
    queryKey: ["hall-of-fame", "riders"],
    queryFn: ({ signal }) =>
      apiClient.get("/api/v1/hall-of-fame/riders", hallOfFameRidersSchema, {
        signal,
      }),
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });
}

export type LinkedInductee = HallOfFameInductee & {
  /** Database rider id, only for inductees whose UCI id matches an inducted database rider. */
  riderId: string | null;
};

/** Links content inductees to inducted database riders by UCI id; the database date wins. */
export function linkInductees(
  inductees: readonly HallOfFameInductee[],
  riders: readonly HallOfFameRider[] | undefined,
): LinkedInductee[] {
  const byUciId = new Map(
    (riders ?? [])
      .filter((rider) => rider.uciId)
      .map((rider) => [rider.uciId, rider]),
  );
  return inductees.map((inductee) => {
    const rider = inductee.uciId ? byUciId.get(inductee.uciId) : undefined;
    return rider
      ? { ...inductee, riderId: rider.riderId, inductedOn: rider.inductedOn }
      : { ...inductee, riderId: null };
  });
}

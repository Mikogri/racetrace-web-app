import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiClient } from "../../../lib/api-client";
import { entityIdSchema, nullableStringSchema } from "../../../lib/validation";

const stintSchema = z.object({
  id: entityIdSchema,
  riderId: entityIdSchema,
  firstName: nullableStringSchema,
  lastName: nullableStringSchema,
  countryCode: nullableStringSchema,
  teamId: entityIdSchema,
  teamName: nullableStringSchema,
  teamCode: nullableStringSchema,
  validFrom: z.string(),
  validTo: nullableStringSchema,
});

/** One period a rider spent in a team (`/api/v1/teams/transfers`). */
export type TeamStint = z.infer<typeof stintSchema>;

export function useTeamStints() {
  return useQuery({
    queryKey: ["analytics", "team-stints"],
    queryFn: ({ signal }) =>
      apiClient.get("/api/v1/teams/transfers", z.array(stintSchema), {
        signal,
      }),
    staleTime: 30 * 60 * 1000,
  });
}

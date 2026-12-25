import { routes } from "../../../config/routes";
import { queryClient } from "../../../lib/react-query";
import { forecastOptions } from "../../home/api/get-home-data";
import { seasonFromSearch } from "../analytics-season";
import { nextRoundOptions, trackHistoryOptions } from "./get-next-round-data";
import { seasonInsightsOptions } from "./get-season-insights";

// Only warm a page on navigation intent, never on a timer or on every app launch.
export async function prefetchAnalytics(to: string) {
  if (to !== routes.analytics && to !== routes.nextRound) return;
  if (window.location.pathname === to && !window.location.search) return;
  const season = seasonFromSearch(new URLSearchParams());
  const category = "elite_men";
  if (to === routes.analytics)
    return queryClient.prefetchQuery(seasonInsightsOptions(season, category));
  try {
    const { nextRound } = await queryClient.fetchQuery({
      ...nextRoundOptions(season),
      retry: false,
    });
    if (!nextRound) return;
    void queryClient.prefetchQuery(
      forecastOptions(nextRound.season, category, nextRound.roundId),
    );
    if (nextRound.trackId != null)
      void queryClient.prefetchQuery(trackHistoryOptions(nextRound, category));
  } catch {
    // The destination owns error handling and retries.
  }
}

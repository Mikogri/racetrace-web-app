import { afterEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../../config/routes";
import { apiClient } from "../../../lib/api-client";
import { queryClient } from "../../../lib/react-query";
import { forecastOptions } from "../../home/api/get-home-data";
import { nextRoundOptions, trackHistoryOptions } from "./get-next-round-data";
import { seasonInsightsOptions } from "./get-season-insights";
import { prefetchAnalytics } from "./prefetch-analytics";

const season = new Date().getUTCFullYear();
const category = "elite_men";

afterEach(() => {
  queryClient.clear();
  vi.restoreAllMocks();
});

describe("analytics navigation intent", () => {
  it("reuses the next-round context and warms the correct target season only once", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({ items: [] });
    const nextRound = { season: season + 1, roundId: "44", trackId: "17" };
    get.mockResolvedValueOnce({ nextRound });
    await Promise.all([
      prefetchAnalytics(routes.nextRound),
      prefetchAnalytics(routes.nextRound),
    ]);
    await prefetchAnalytics(routes.nextRound);
    expect(get).toHaveBeenCalledTimes(3);
    expect(queryClient.getQueryData(nextRoundOptions(season).queryKey)).toEqual(
      { nextRound },
    );
    expect(
      queryClient.getQueryData(
        forecastOptions(nextRound.season, category, "44").queryKey,
      ),
    ).toBeDefined();
    expect(
      queryClient.getQueryData(
        trackHistoryOptions(nextRound, category).queryKey,
      ),
    ).toBeDefined();
  });
  it("does not fetch history or predictions after the calendar ends", async () => {
    const get = vi
      .spyOn(apiClient, "get")
      .mockResolvedValue({ nextRound: null });
    await prefetchAnalytics(routes.nextRound);
    expect(get).toHaveBeenCalledTimes(1);
  });
  it("reuses season analytics and ignores unrelated navigation", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({});
    await prefetchAnalytics(routes.ranking);
    expect(get).not.toHaveBeenCalled();
    await prefetchAnalytics(routes.analytics);
    await prefetchAnalytics(routes.analytics);
    expect(get).toHaveBeenCalledTimes(1);
    expect(
      queryClient.getQueryData(
        seasonInsightsOptions(season, category).queryKey,
      ),
    ).toBeDefined();
  });
});

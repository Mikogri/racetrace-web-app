import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { apiClient } from "../../../lib/api-client";
import { useRiderTitles } from "./get-rider-titles";

const season = new Date().getFullYear();

const rounds = [
  // Older world championships: superseded by round 2.
  ["1", season - 1, "2000-09-01", "SUI", "world_championship", "completed"],
  ["2", season, "2099-08-27", "ITA", "world_championship", "completed"],
  ["3", season, "2099-09-30", "USA", "world_championship", "upcoming"],
  ["4", season, "2099-06-01", "FRA", "continental_championship", "completed"],
  ["5", season, "2099-05-01", "AUS", "continental_championship", "completed"],
  ["6", season, "2099-07-01", "GBR", "national_championship", "completed"],
  ["7", season, "2099-07-02", "FRA", "national_championship", "completed"],
  ["8", season, "2099-06-10", "FRA", "world_cup", "completed"],
].map(([roundId, roundSeason, startDate, countryCode, code, status]) => ({
  roundId,
  season: roundSeason,
  startDate,
  countryCode,
  competitionClassCode: code,
  status,
}));

/** Final winner per round. */
const winners: Record<string, string> = {
  "1": "99",
  "2": "17",
  "4": "17",
  "5": "50",
  "6": "17",
  "7": "60",
};

beforeEach(() => {
  vi.spyOn(apiClient, "get").mockImplementation((async (
    path: string,
    _schema: unknown,
    options?: { query?: Record<string, unknown> },
  ) => {
    if (path === "/api/v1/rounds") {
      return {
        items: rounds.filter(
          (round) => round.season === options?.query?.season,
        ),
      };
    }
    if (path === "/api/v1/analytics/season-insights") {
      // This season's World Cup is still running; last season's was won by rider 17.
      return {
        champions:
          options?.query?.season === season - 1
            ? [
                {
                  riderId: "17",
                  title: "World Cup Champion",
                  kind: "series_champion",
                },
                {
                  riderId: "99",
                  title: "World Champion",
                  kind: "world_champion",
                },
              ]
            : [],
      };
    }
    const roundId = /rounds\/(\d+)\/results/.exec(path)?.[1] ?? "";
    expect(options?.query).toMatchObject({ sessionType: "final" });
    return {
      items: [
        { riderId: null, position: null },
        { riderId: winners[roundId], position: 1 },
        { riderId: "1", position: 2 },
      ],
    };
  }) as typeof apiClient.get);
});

afterEach(() => vi.restoreAllMocks());

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

it("finds world, World Cup, continental and national titles from the latest editions", async () => {
  const { result } = renderHook(
    () =>
      useRiderTitles({
        riderId: "17",
        category: "elite_men",
        countryCode: "GBR",
      }),
    { wrapper },
  );
  expect(result.current.isPending).toBe(true);
  await waitFor(() => expect(result.current.isPending).toBe(false));
  await waitFor(() =>
    expect(result.current.titles.map((title) => title.kind)).toEqual([
      "world",
      "world_cup",
      "continental",
      "national",
    ]),
  );
  expect(result.current.titles[1]).toMatchObject({
    roundId: null,
    season: season - 1,
  });
  expect(result.current.titles[2]).toMatchObject({ roundId: "4" });
});

it("gives no title for an older edition or another country", async () => {
  const { result } = renderHook(
    () =>
      useRiderTitles({
        riderId: "99",
        category: "elite_men",
        countryCode: "NZL",
      }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.isPending).toBe(false));
  // Two seasons of rounds, two winners, two seasons of insights for the World Cup.
  expect(apiClient.get).toHaveBeenCalledTimes(6);
  expect(result.current.titles).toEqual([]);
});

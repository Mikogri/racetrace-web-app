export const routes = {
  home: "/",
  news: "/beyond",
  newsArticle: (slug: string) => `/beyond/${encodeURIComponent(slug)}`,
  analytics: "/analytics",
  lastRound: "/analytics/last-round",
  nextRound: "/analytics/next-round",
  transfers: "/analytics/transfers",
  teams: "/analytics/teams",
  ranking: "/ranking",
  results: "/results",
  live: "/live",
  liveRound: (roundId: string, season?: number) =>
    `/live?roundId=${encodeURIComponent(roundId)}${season ? `&season=${season}` : ""}`,
  compare: "/analytics/compare",
  fantasy: "/fantasy",
  about: "/about",
  hallOfFame: "/hall-of-fame",
  hallOfFameInductee: (slug: string) =>
    `/hall-of-fame/inductees/${encodeURIComponent(slug)}`,
  hallOfFameRun: (slug: string) =>
    `/hall-of-fame/runs/${encodeURIComponent(slug)}`,
  privacyPolicy: "/privacy-policy",
  liveResults: (
    sessionKey: string,
    context?: string,
    roundId?: string,
    season?: number,
  ) => {
    const query = new URLSearchParams();
    if (context) query.set("context", context);
    if (roundId) query.set("roundId", roundId);
    if (season) query.set("season", String(season));
    const suffix = query.size > 0 ? `?${query.toString()}` : "";
    return `/live/results/${encodeURIComponent(sessionKey)}${suffix}`;
  },
  round: (roundId: string) => `/results/rounds/${encodeURIComponent(roundId)}`,
  rider: (riderId: string) => `/riders/${encodeURIComponent(riderId)}`,
  riderResults: (riderId: string) =>
    `/riders/${encodeURIComponent(riderId)}/results`,
  riderTracks: (riderId: string) =>
    `/riders/${encodeURIComponent(riderId)}/tracks`,
} as const;

export type NavigationLink = {
  label: string;
  to: string;
  title?: string;
  // Featured items get the gold treatment in the navigation.
  featured?: boolean;
};

/** A menu entry that does not navigate itself but opens its own links. */
export type NavigationGroup = {
  label: string;
  items: readonly NavigationLink[];
};

export type NavigationItem = NavigationLink | NavigationGroup;

export const isNavigationGroup = (
  item: NavigationItem,
): item is NavigationGroup => "items" in item;

export const navigationItems: readonly NavigationItem[] = [
  { label: "Beyond", to: routes.news },
  { label: "Results", to: routes.results },
  { label: "Ranking", to: routes.ranking },
  { label: "Live", to: routes.live },
  { label: "Fantasy", to: routes.fantasy },
  { label: "Analyze", to: routes.analytics },
  {
    label: "HOF",
    title: "Hall of Fame",
    to: routes.hallOfFame,
    featured: true,
  },
  { label: "About", to: routes.about },
];

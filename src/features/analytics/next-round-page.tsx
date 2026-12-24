import { useQuery } from "@tanstack/react-query";
import { startTransition } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorState } from "../../components/feedback/states";
import { seasonsQueryOptions } from "../../components/filters/api/get-seasons";
import {
  PageContainer,
  PageHeader,
} from "../../components/layout/page-container";
import { SegmentedControl } from "../../components/navigation/segmented-control";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";
import { AnalyticsTabs } from "./analytics-tabs";
import { normalizeDisplayName } from "../../utils/display-name";
import { formatCategoryLabel } from "../../utils/categories";
import {
  usePodiumPredictor,
  useSeasonOverview,
  type HomeSummary,
} from "../home/api/get-home-data";
import { NextRoundSection } from "../home/components/home-sections";
import { seasonFromSearch } from "./analytics-season";
import { useSeasonRounds, useTrackHistory } from "./api/get-next-round-data";
import {
  CalendarSection,
  ConditionsSection,
  ForecastSection,
  HistorySection,
  MarginsSection,
  RoundHero,
  TrackSection,
  type UpcomingRound,
} from "./next-round/next-round-sections";
import { Section, SectionSkeleton } from "./analytics-section";
import insightStyles from "./season-insights.module.css";
import styles from "./next-round/next-round.module.css";
import tableStyles from "../../components/data-display/data-table.module.css";
import roundAnalysisStyles from "../rounds/components/round-analysis.module.css";

const categories = ["elite_men", "elite_women"];

function Upcoming({
  round,
  category,
  edition,
  onParamChange,
}: {
  round: UpcomingRound;
  category: string;
  edition: string | null;
  onParamChange: (key: "category" | "edition", value: string) => void;
}) {
  const calendar = useSeasonRounds(round.season);
  const previousCalendar = useSeasonRounds(round.season - 1);
  const rounds = calendar.data ?? [];
  // The wait began when the last completed round before this one ended, this season or last.
  const waitSince =
    [...(previousCalendar.data ?? []), ...rounds]
      .filter(
        (item) =>
          item.status === "completed" &&
          (item.endDate ?? item.startDate ?? "") < (round.startDate ?? ""),
      )
      .map((item) => item.endDate ?? item.startDate ?? "")
      .sort()
      .at(-1) ?? null;
  const roundIndex = rounds.findIndex((item) => item.roundId === round.roundId);
  const history = useTrackHistory(round, category);
  const editions = history.editions;
  const podiums = history.podiums;
  const prediction = usePodiumPredictor(round.season, category);
  // A refetch with data already on screen (a category switch): dim the frame, show progress.
  const updating =
    (prediction.isFetching && !prediction.isPending) ||
    (history.isFetching && !history.isPending);

  const selectedIndex = Math.max(
    0,
    editions.findIndex((item) => item.roundId === edition),
  );
  const selected = editions[selectedIndex] ?? null;
  // Each edition here, oldest first: its winner, time, margin and conditions.
  const trackWinners = editions
    .map((item, index) => {
      const podium = podiums[index];
      const winner = podium?.riders.find((rider) => rider.position === 1);
      const second = podium?.riders.find((rider) => rider.position === 2);
      return {
        season: item.season,
        name: winner?.fullName ? normalizeDisplayName(winner.fullName) : null,
        time: winner?.finalTime ?? null,
        margin: second?.finalGapToLeader ?? null,
        condition: podium?.condition ?? null,
        finishers: podium?.finishers ?? null,
        podium: (podium?.riders ?? []).map((rider) => ({
          position: rider.position,
          name: rider.fullName ? normalizeDisplayName(rider.fullName) : null,
          team: rider.teamName ? normalizeDisplayName(rider.teamName) : null,
          country: rider.countryCode,
          gap: rider.position === 1 ? 0 : rider.finalGapToLeader,
        })),
      };
    })
    .reverse();

  const venue = round.venueName ?? round.trackName ?? "Next Round";

  return (
    <>
      <PageHeader
        title={venue}
        eyebrow={[
          `${round.season} Season`,
          round.competitionClassName ?? "Competition",
          round.roundNumber ? `Round ${round.roundNumber}` : "Next Round",
        ].join(" / ")}
        description="The next round at a glance: the countdown, the track and its history, and the win forecast."
      />
      <AnalyticsTabs />

      <div className={styles.filterRow}>
        <SegmentedControl
          label="Category"
          options={categories.map((value) => ({
            value,
            label: formatCategoryLabel(value),
          }))}
          value={category}
          onChange={(value) => onParamChange("category", value)}
        />
      </div>

      {/* One frame of sections, as on Season Analytics; the frame runs down to the footer.
          While a category switch loads, the frame dims under a progress bar, as there. */}
      <div className={roundAnalysisStyles.wrapper} aria-busy={updating}>
        {updating ? (
          <div
            className={tableStyles.tableProgress}
            role="progressbar"
            aria-label="Updating next round"
          >
            <span />
          </div>
        ) : null}
        <div
          className={`${insightStyles.board} ${updating ? roundAnalysisStyles.updating : ""}`}
        >
          <RoundHero
            round={round}
            roundIndex={roundIndex >= 0 ? roundIndex : null}
            roundsCount={calendar.data ? rounds.length : null}
            waitSince={waitSince}
          />
          <div className={insightStyles.pair}>
            <TrackSection round={round} />
            <CalendarSection
              season={round.season}
              rounds={rounds}
              nextRoundId={round.roundId}
              loading={calendar.isPending}
              error={calendar.isError}
            />
          </div>
          <div className={insightStyles.pair}>
            <HistorySection
              editions={editions}
              podiums={podiums}
              selectedId={selected?.roundId ?? null}
              loading={history.isPending}
              onSelect={(roundId) => onParamChange("edition", roundId)}
            />
            <ForecastSection
              prediction={prediction.data}
              loading={prediction.isPending}
              error={prediction.isError}
            />
          </div>
          <div className={insightStyles.pair}>
            <ConditionsSection
              winners={trackWinners}
              loading={history.isPending}
            />
            <MarginsSection
              winners={trackWinners}
              loading={history.isPending}
            />
          </div>
        </div>
      </div>
    </>
  );
}

/** The frame while the next round is looked up, in the shape of the loaded page. */
function NextRoundSkeleton() {
  const pairs: Array<[string, number, string, number]> = [
    ["Track", 300, "Calendar", 300],
    ["History Here", 320, "Win Forecast", 300],
    ["Conditions History", 220, "Time Margins", 220],
  ];
  return (
    <div
      className={insightStyles.board}
      role="status"
      aria-label="Loading next round"
    >
      <div className={styles.hero}>
        <div className={styles.heroCard}>
          <SectionSkeleton label="Round" height={96} />
        </div>
        <div className={styles.heroCard}>
          <SectionSkeleton label="Countdown" height={96} />
        </div>
      </div>
      {pairs.map(([left, leftHeight, right, rightHeight]) => (
        <div key={left} className={insightStyles.pair}>
          <Section title={left} info="Loading">
            <SectionSkeleton label={left} height={leftHeight} />
          </Section>
          <Section title={right} info="Loading">
            <SectionSkeleton label={right} height={rightHeight} />
          </Section>
        </div>
      ))}
    </div>
  );
}

/**
 * Analytics › Next Round, in the style of Season Analytics: a header and a category switch, then
 * one frame of plain lists: the round and a live countdown; the track next to the season
 * calendar; the history here (the riders with podiums here by edition, a year picking the final
 * shown under it) next to the win forecast; then the conditions of every final here next to their time
 * margins.
 * When the season is over, it shows the first round of the next season once its calendar exists;
 * before that, the season-over card.
 */
export default function NextRoundPage() {
  usePageMeta(pageMeta.nextRound);
  const [searchParams, setSearchParams] = useSearchParams();
  const season = seasonFromSearch(searchParams);
  const category = searchParams.get("category") ?? "elite_men";
  const overviewQuery = useSeasonOverview(season);
  // The season is over: the next round may already be in next season's calendar.
  const followingQuery = useSeasonOverview(season + 1, {
    enabled:
      !searchParams.get("season") &&
      overviewQuery.isSuccess &&
      !overviewQuery.data.nextRound,
  });
  const nextRound =
    overviewQuery.data?.nextRound ?? followingQuery.data?.nextRound ?? null;
  const waiting =
    overviewQuery.isPending ||
    (followingQuery.fetchStatus === "fetching" && !followingQuery.data);
  const needsSeasonHistory = overviewQuery.data?.progress.roundsCount === 0;
  const seasonsQuery = useQuery({
    ...seasonsQueryOptions(),
    enabled: needsSeasonHistory,
  });
  const latestSeason = seasonsQuery.data?.items
    .filter((year) => year <= season)
    .sort((a, b) => b - a)[0];

  const setParam = (key: "category" | "edition", value: string) =>
    startTransition(() =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set(key, value);
          return next;
        },
        { replace: true, preventScrollReset: true },
      ),
    );

  if (nextRound) {
    return (
      <PageContainer className={insightStyles.page}>
        <Upcoming
          round={nextRound}
          category={category}
          edition={searchParams.get("edition")}
          onParamChange={setParam}
        />
      </PageContainer>
    );
  }

  const summary: HomeSummary = {
    season,
    category,
    nextRound: null,
    lastCompletedRound: overviewQuery.data?.lastCompletedRound ?? null,
    lastRoundResults: [],
    seasonTopRated: [],
    currentStandings: [],
  };
  return (
    <PageContainer>
      <PageHeader
        title="Next Round"
        eyebrow={`${season} Season / Analytics`}
        description="The next round at a glance: the countdown, the track and its history, and the win forecast."
      />
      <AnalyticsTabs />
      {waiting ? (
        <NextRoundSkeleton />
      ) : overviewQuery.isError ? (
        <ErrorState
          message={overviewQuery.error.message}
          onRetry={() => void overviewQuery.refetch()}
        />
      ) : (
        <NextRoundSection
          summary={summary}
          loading={needsSeasonHistory && seasonsQuery.isPending}
          error={needsSeasonHistory && seasonsQuery.isError}
          {...(needsSeasonHistory && latestSeason != null
            ? { nextSeason: latestSeason + 1 }
            : {})}
        />
      )}
    </PageContainer>
  );
}

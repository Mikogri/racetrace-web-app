import { useQuery } from "@tanstack/react-query";
import { startTransition, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { seasonsQueryOptions } from "../../components/filters/api/get-seasons";
import {
  PageContainer,
  PageHeader,
} from "../../components/layout/page-container";
import { ErrorState } from "../../components/feedback/states";
import { SegmentedControl } from "../../components/navigation/segmented-control";
import { SummaryBanner } from "../../components/ui/panel";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";
import { useRowReveal } from "../../hooks/use-row-reveal";
import {
  formatCategoryAbbreviation,
  formatCategoryLabel,
} from "../../utils/categories";
import { normalizeDisplayName } from "../../utils/display-name";
import { seasonFromSearch } from "./analytics-season";
import { AnalyticsTabs } from "./analytics-tabs";
import { useSeasonInsights } from "./api/get-season-insights";
import {
  ChampionshipBattle,
  CompetitivenessPanel,
  PeakPerformancePanel,
  PositionSwingsPanel,
  SeasonFieldSpread,
  SeasonTitles,
  SectorImpactMap,
  ChampionLeadPanel,
  CountryPointsPanel,
  PointsLostPanel,
} from "./season-insights-sections";
import insightStyles from "./season-insights.module.css";
import roundAnalysisStyles from "../rounds/components/round-analysis.module.css";
import tableStyles from "../../components/data-display/data-table.module.css";
// Panels and frames share the look of the round pages (see the Next Round styles).
import styles from "./next-round/next-round.module.css";

/**
 * The backdrops of the season titles (dotted map, chevrons) are off and their switch is hidden.
 * Set to true to bring the With / Without switch back.
 */
const showTitlePatternSwitch: boolean = false;

const categories = ["elite_men", "elite_women", "junior_men", "junior_women"];

/**
 * Analytics: one season and category at a glance, all from `/api/v1/analytics/season-insights`:
 * the season's titles, the championship battle, peak rounds, the most competitive final, final vs
 * pre-final swings, the season's field spread, the top five's and world champion's round-by-round swings and the
 * sector impact map.
 */
export default function SeasonAnalyticsPage() {
  usePageMeta(pageMeta.analytics);
  const [searchParams, setSearchParams] = useSearchParams();
  const seasons = useQuery(seasonsQueryOptions());
  const available = useMemo(
    () =>
      // Seasons that have started: a calendar announced for next year has no results yet.
      [...(seasons.data?.items ?? [])]
        .filter((year) => year <= new Date().getUTCFullYear())
        .sort((a, b) => b - a)
        .slice(0, 6),
    [seasons.data],
  );
  const requested = seasonFromSearch(searchParams);
  const season =
    searchParams.get("season") || !available.length
      ? requested
      : (available.find((year) => year <= requested) ?? available[0]!);
  const category = categories.includes(searchParams.get("category") ?? "")
    ? searchParams.get("category")!
    : "elite_men";

  const [patterns, setPatterns] = useState(false);
  const insights = useSeasonInsights(season, category);
  const data = insights.data;
  // The page and its skeletons show at once; the frame's rows then render from the data, those
  // on screen first, one per frame, and the rest later, so no long task holds the page.
  const boardRef = useRef<HTMLDivElement>(null);
  const rowReady = useRowReveal(boardRef, 7);
  const rowProps = (row: number) => ({
    data: rowReady(row) ? data : undefined,
    loading: insights.isPending || !rowReady(row),
  });
  const updating = insights.isFetching && !insights.isPending;
  const completed = data?.rounds.filter((round) => round.completed).length;
  const leader = data?.championships[0]?.riders[0];

  const setParam = (key: "season" | "category", value: string) =>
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

  return (
    <PageContainer className={insightStyles.page}>
      <PageHeader
        title="Season Analytics"
        eyebrow={`${season} Season / ${formatCategoryLabel(category)}`}
        description="The season at a glance: the title race, the standout rounds and where the time was won and lost."
      />
      <AnalyticsTabs />
      <div className={styles.filterRow}>
        {available.length > 0 ? (
          <>
            <SegmentedControl
              label="Season"
              options={available.map((year) => ({
                value: String(year),
                label: String(year),
              }))}
              value={String(season)}
              onChange={(value) => setParam("season", value)}
            />
            <span className={styles.filterDot} aria-hidden="true" />
          </>
        ) : null}
        <SegmentedControl
          label="Category"
          options={categories.map((value) => ({
            value,
            label: formatCategoryAbbreviation(value),
            tooltip: formatCategoryLabel(value),
          }))}
          value={category}
          onChange={(value) => setParam("category", value)}
        />
      </div>
      {showTitlePatternSwitch ? (
        <div className={insightStyles.patternSwitch}>
          <span>Title patterns</span>
          <SegmentedControl
            label="Title patterns"
            options={[
              { value: "with", label: "With" },
              { value: "without", label: "Without" },
            ]}
            value={patterns ? "with" : "without"}
            onChange={(value) => setPatterns(value === "with")}
          />
        </div>
      ) : null}
      <SummaryBanner loading={insights.isFetching}>
        {`${season} Season · ${completed ?? "--"}/${data?.rounds.length ?? "--"} Rounds · ${leader ? `${data?.championships[0]?.complete ? "Champion" : "Leader"} ${normalizeDisplayName(leader.name)} ${leader.total}` : "No points yet"}`}
      </SummaryBanner>
      {/* A failed load shows one message, not every section empty, as on a round's Analytics
          tab. While another season or category loads, the current one stays, dimmed, under a
          progress bar. */}
      {insights.isError && !data ? (
        <ErrorState
          message={insights.error.message}
          onRetry={() => void insights.refetch()}
        />
      ) : (
        <div
          className={roundAnalysisStyles.wrapper}
          aria-busy={insights.isFetching}
        >
          {updating ? (
            <div
              className={tableStyles.tableProgress}
              role="progressbar"
              aria-label="Updating season analytics"
            >
              <span />
            </div>
          ) : null}
          <div
            ref={boardRef}
            className={`${insightStyles.board} ${updating ? roundAnalysisStyles.updating : ""}`}
          >
            <SeasonTitles {...rowProps(0)} patterns={patterns} />
            <ChampionshipBattle {...rowProps(1)} />
            <div className={insightStyles.pair}>
              <PeakPerformancePanel {...rowProps(2)} />
              <CompetitivenessPanel {...rowProps(2)} />
            </div>
            <div className={insightStyles.pair}>
              <PositionSwingsPanel {...rowProps(3)} />
              <SeasonFieldSpread {...rowProps(3)} />
            </div>
            <div className={insightStyles.pair}>
              <SectorImpactMap {...rowProps(4)} />
              <ChampionLeadPanel {...rowProps(4)} />
            </div>
            <PointsLostPanel {...rowProps(5)} />
            <CountryPointsPanel {...rowProps(6)} />
          </div>
        </div>
      )}
    </PageContainer>
  );
}

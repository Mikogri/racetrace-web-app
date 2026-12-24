import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useContextFilterOptions } from "../../components/filters/api/get-filter-options";
import { ContextFilters } from "../../components/filters/context-filters";
import { ErrorState } from "../../components/feedback/states";
import {
  PageContainer,
  PageHeader,
} from "../../components/layout/page-container";
import { AnalyticsTabs } from "../analytics/analytics-tabs";
import { SelectRiderModal } from "../../components/overlays/select-rider-modal";
import { useMetricsFilters } from "../../hooks/use-metrics-filters";
import type { RiderSummary } from "../../types/domain";
import { useCompare } from "./api/get-compare";
import { CompareRiderHero } from "./components/compare-rider-hero";
import {
  CompareConsistencyChart,
  CompareMetricChart,
  ComparePointsHistory,
  ComparePositionChart,
  CompareRatingHistory,
  CompareResultsChart,
  CompareSectorTable,
  CompareStatisticsTable,
} from "./components/compare-panels";
import styles from "./compare-page.module.css";
import insightStyles from "../analytics/season-insights.module.css";
import roundAnalysisStyles from "../rounds/components/round-analysis.module.css";
import tableStyles from "../../components/data-display/data-table.module.css";
import { formatCategoryLabel } from "../../utils/categories";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";

type ActiveSlot = "a" | "b" | null;

function SkeletonCell({ kind }: { kind: "chart" | "table" | "wide" }) {
  const className =
    kind === "chart"
      ? styles.skeletonChart
      : kind === "table"
        ? styles.skeletonTable
        : styles.skeletonWide;
  return (
    <div className={`${styles.cell} ${styles.skeleton} ${className}`}>
      <i />
      {kind === "table" ? (
        Array.from({ length: 3 }, (_, index) => <span key={index} />)
      ) : (
        <span />
      )}
    </div>
  );
}

/** The rows of the frame while the comparison loads, in the shape of the data rows. */
function CompareDataSkeleton() {
  return (
    <div
      className={styles.skeletonRows}
      role="status"
      aria-label="Loading comparison data"
    >
      <div className={insightStyles.pair}>
        <SkeletonCell kind="chart" />
        <SkeletonCell kind="chart" />
      </div>
      <div className={insightStyles.pair}>
        <SkeletonCell kind="table" />
        <SkeletonCell kind="table" />
      </div>
      <div className={insightStyles.pair}>
        <SkeletonCell kind="wide" />
        <SkeletonCell kind="wide" />
      </div>
    </div>
  );
}

export default function ComparePage() {
  usePageMeta(pageMeta.compare);
  const { filters, setFilters } = useMetricsFilters();
  const [searchParams, setSearchParams] = useSearchParams();
  const filterOptions = useContextFilterOptions();
  const compareFilterOptions = useMemo(
    () => ({
      ...filterOptions.options,
      categories: filterOptions.options.categories.map((option) => ({
        ...option,
        label: option.tooltip ?? formatCategoryLabel(option.value),
      })),
    }),
    [filterOptions.options],
  );
  const [selectedRiders, setSelectedRiders] = useState<
    Record<string, RiderSummary>
  >({});
  const [activeSlot, setActiveSlot] = useState<ActiveSlot>(null);
  const riderAId = searchParams.get("riderA");
  const riderBId = searchParams.get("riderB");
  const comparisonFilters = useMemo(
    () => ({
      ...filters,
      categories: [filters.categories[0] ?? "elite_men"],
    }),
    [filters],
  );
  const selectedIds = [riderAId, riderBId].filter((item): item is string =>
    Boolean(item),
  );
  const bothSelected =
    riderAId !== null && riderBId !== null && new Set(selectedIds).size === 2;
  const compareQuery = useCompare(selectedIds, comparisonFilters);
  const isUpdating = compareQuery.isFetching && !compareQuery.isPending;
  const riderADetails = compareQuery.data?.riders.find(
    (rider) => rider.riderId === riderAId,
  );
  const riderBDetails = compareQuery.data?.riders.find(
    (rider) => rider.riderId === riderBId,
  );
  const riderSummary = (id: string | null, details: typeof riderADetails) => {
    if (id === null) return null;
    return (
      selectedRiders[id] ?? {
        id,
        name: details?.fullName ?? "--",
        team: details?.teamName ?? null,
        country: details?.countryCode ?? null,
        category: details?.currentCategory ?? null,
        profileImageUrl: null,
      }
    );
  };
  const riderA = riderSummary(riderAId, riderADetails);
  const riderB = riderSummary(riderBId, riderBDetails);

  /** Puts riders in slots and in the URL at once (two picks from the modal fill both). */
  const selectRiders = (
    picks: ReadonlyArray<[Exclude<ActiveSlot, null>, RiderSummary]>,
  ) => {
    const next = new URLSearchParams(searchParams);
    for (const [slot, rider] of picks)
      next.set(slot === "a" ? "riderA" : "riderB", rider.id);
    setSelectedRiders((current) => ({
      ...current,
      ...Object.fromEntries(picks.map(([, rider]) => [rider.id, rider])),
    }));
    setSearchParams(next, { replace: true });
  };

  return (
    <PageContainer className={insightStyles.page}>
      <PageHeader
        title="Compare"
        eyebrow="Statistics / Comparison / Versus"
        description="Compare riders across seasons or date ranges using key performance metrics and results."
      />
      <AnalyticsTabs />
      <ContextFilters
        options={compareFilterOptions}
        value={comparisonFilters}
        onChange={setFilters}
        disabled={filterOptions.isPending}
      />

      {/* One frame, as Season Analytics: the riders, then the data in rows of two divided by
          hairlines, running down to the footer. While new filters load, it stays dimmed under
          the table progress bar. */}
      <div className={roundAnalysisStyles.wrapper} aria-busy={isUpdating}>
        {isUpdating ? (
          <div
            className={tableStyles.tableProgress}
            role="progressbar"
            aria-label="Updating comparison data"
          >
            <span />
          </div>
        ) : null}
        <div
          className={`${insightStyles.board} ${isUpdating ? roundAnalysisStyles.updating : ""}`}
        >
          <div className={`${styles.cell} ${styles.riders}`}>
            <CompareRiderHero
              key={`a-${riderAId ?? "empty"}`}
              slot="a"
              rider={riderA}
              details={riderADetails}
              selectedCategory={comparisonFilters.categories[0] ?? "elite_men"}
              onSelect={() => setActiveSlot("a")}
            />
            <span className={styles.versus}>VS</span>
            <CompareRiderHero
              key={`b-${riderBId ?? "empty"}`}
              slot="b"
              rider={riderB}
              details={riderBDetails}
              selectedCategory={comparisonFilters.categories[0] ?? "elite_men"}
              onSelect={() => setActiveSlot("b")}
            />
          </div>

          {bothSelected && compareQuery.isPending ? (
            <CompareDataSkeleton />
          ) : null}
          {bothSelected && compareQuery.isError ? (
            <div className={styles.cell}>
              <ErrorState
                message={compareQuery.error.message}
                onRetry={() => void compareQuery.refetch()}
              />
            </div>
          ) : null}
          {compareQuery.data ? (
            <>
              <div className={`${insightStyles.pair} ${styles.dataRow}`}>
                <div className={styles.cell}>
                  <CompareResultsChart data={compareQuery.data} />
                </div>
                <div className={styles.cell}>
                  <CompareMetricChart data={compareQuery.data} />
                </div>
              </div>
              <div className={`${insightStyles.pair} ${styles.dataRow}`}>
                <div className={styles.cell}>
                  <CompareSectorTable data={compareQuery.data} />
                </div>
                <div className={styles.cell}>
                  <CompareStatisticsTable data={compareQuery.data} />
                </div>
              </div>
              <div className={`${insightStyles.pair} ${styles.dataRow}`}>
                <div className={styles.cell}>
                  <ComparePositionChart data={compareQuery.data} />
                </div>
                <div className={styles.cell}>
                  <CompareConsistencyChart data={compareQuery.data} />
                </div>
              </div>
              <div className={`${insightStyles.pair} ${styles.dataRow}`}>
                <div className={styles.cell}>
                  <ComparePointsHistory data={compareQuery.data} />
                </div>
                <div className={styles.cell}>
                  <CompareRatingHistory data={compareQuery.data} />
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      <SelectRiderModal
        open={activeSlot !== null}
        onClose={() => setActiveSlot(null)}
        filters={comparisonFilters}
        excludedRiderIds={selectedIds}
        // Two riders can be picked only into an empty comparison; otherwise the pick goes to the
        // slot that was clicked.
        maxSelected={selectedIds.length === 0 ? 2 : 1}
        selectionLabels={["A", "B"]}
        onConfirm={(riders) => {
          // One pick fills the slot that was clicked; two fill A and B, in the order picked.
          const [first, second] = riders;
          if (second && first) {
            selectRiders([
              ["a", first],
              ["b", second],
            ]);
          } else if (first && activeSlot) {
            const otherRiderId = activeSlot === "a" ? riderBId : riderAId;
            if (first.id !== otherRiderId) selectRiders([[activeSlot, first]]);
          }
          setActiveSlot(null);
        }}
      />
    </PageContainer>
  );
}

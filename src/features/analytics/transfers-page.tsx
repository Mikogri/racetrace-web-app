import { startTransition, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import infoIcon from "../../assets/info-hexagon.svg";
import { AppTooltip } from "../../components/overlays/tooltip";
import { TableFeedbackState } from "../../components/feedback/states";
import {
  PageContainer,
  PageHeader,
} from "../../components/layout/page-container";
import { SegmentedControl } from "../../components/navigation/segmented-control";
import { SummaryBanner } from "../../components/ui/panel";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";
import { useTeamStints } from "./api/get-transfers";
import {
  boardSeasons,
  buildBoard,
  type BoardScope,
} from "./transfers/transfer-board";
import { TransferMap3D } from "./transfers/transfer-map-3d";
import styles from "./transfers/transfers.module.css";

export default function TransfersPage() {
  usePageMeta(pageMeta.transfers);
  const [searchParams, setSearchParams] = useSearchParams();
  const stints = useTeamStints();
  const seasons = useMemo(() => boardSeasons(stints.data ?? []), [stints.data]);
  const requested = searchParams.get("season");
  const scope: BoardScope =
    requested === "all"
      ? "all"
      : seasons.includes(Number(requested))
        ? Number(requested)
        : (seasons[0] ?? "all");
  const model = useMemo(
    () => (stints.data ? buildBoard(stints.data, scope) : null),
    [stints.data, scope],
  );

  const setScope = (value: string) =>
    startTransition(() =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set("season", value);
          return next;
        },
        { replace: true, preventScrollReset: true },
      ),
    );

  return (
    <PageContainer className={styles.page}>
      <PageHeader
        title="Transfers"
        eyebrow="Analytics / Teams / Riders"
        description="Every move between teams as a 3D map: teams are points, each rider's path runs from the team they left to the team they joined."
      />
      {stints.isPending ? (
        <TableFeedbackState type="loading" />
      ) : stints.isError || !model ? (
        <TableFeedbackState
          type="error"
          onRetry={() => void stints.refetch()}
        />
      ) : (
        <>
          <div className={styles.toolbar}>
            <SegmentedControl
              label="Season"
              value={String(scope)}
              onChange={setScope}
              options={[
                ...seasons.map((season) => ({
                  value: String(season),
                  label: String(season),
                })),
                { value: "all", label: "All" },
              ]}
            />
            <span className={styles.toolbarEnd}>
              <AppTooltip content="A 3D map of every move. Each point is a team, placed left to right by its first move; each line is a rider moving from the team they left to the team they joined, and a short line fading in is a rider new to the series. Every line has its own shape, the same on every visit. Drag to turn the map, scroll or use + and − to zoom, and hover a line or a point to follow its paths.">
                <button
                  type="button"
                  className={styles.info}
                  aria-label="How to read the transfer map"
                >
                  <img src={infoIcon} alt="" width={16} height={16} />
                </button>
              </AppTooltip>
            </span>
          </div>
          <SummaryBanner>
            {`${scope === "all" ? "All seasons" : `${scope} Season`} · ${model.moves} ${model.moves === 1 ? "Move" : "Moves"} · ${model.newRiders} New ${model.newRiders === 1 ? "Rider" : "Riders"} · ${model.teams.length} Teams`}
          </SummaryBanner>
          {model.teams.length === 0 ? (
            <TableFeedbackState type="empty" />
          ) : (
            <TransferMap3D key={String(scope)} model={model} />
          )}
        </>
      )}
    </PageContainer>
  );
}

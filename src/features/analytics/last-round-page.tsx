import { Navigate, useSearchParams } from "react-router-dom";
import { TableFeedbackState } from "../../components/feedback/states";
import { PageContainer, Section } from "../../components/layout/page-container";
import { routes } from "../../config/routes";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";
import { useSeasonOverview } from "../home/api/get-home-data";
import { seasonFromSearch } from "./analytics-season";
import styles from "./analytics-page.module.css";

/**
 * Analytics › Last Round: opens the details of the last completed round. Before the first round
 * of a season it falls back to the last round of the previous season.
 */
export default function LastRoundPage() {
  usePageMeta(pageMeta.lastRound);
  const [searchParams] = useSearchParams();
  const season = seasonFromSearch(searchParams);
  const current = useSeasonOverview(season);
  const currentRound = current.data?.lastCompletedRound;
  const previous = useSeasonOverview(season - 1, {
    enabled: current.isSuccess && !currentRound,
  });
  const round = currentRound ?? previous.data?.lastCompletedRound;

  if (round) return <Navigate to={routes.round(round.roundId)} replace />;

  const failed = current.isError || previous.isError;
  const empty = current.isSuccess && previous.isSuccess && !round;
  return (
    <PageContainer className={styles.page}>
      <h1 className={styles.srOnly}>Last Round</h1>
      <Section className={styles.section}>
        {failed ? (
          <TableFeedbackState type="error" />
        ) : empty ? (
          <TableFeedbackState
            type="empty"
            label="No completed rounds yet"
            description="Round details appear here once the first race of the season is over."
          />
        ) : (
          <TableFeedbackState type="loading" />
        )}
      </Section>
    </PageContainer>
  );
}

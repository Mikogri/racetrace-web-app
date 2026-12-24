import { useEffect, useState, type CSSProperties } from "react";
import { TableFeedbackState } from "../../../components/feedback/states";
import { RiderLink } from "../../../components/navigation/rider-navigation";
import { formatCountryName } from "../../../utils/countries";
import { normalizeDisplayName } from "../../../utils/display-name";
import {
  formatDateRange,
  formatGap,
  formatOneDecimal,
  formatRaceTime,
} from "../../../utils/formatters";
import type { HomePrediction, HomeSummary } from "../../home/api/get-home-data";
import { Section, SectionSkeleton } from "../analytics-section";
import {
  countdownParts,
  podiumLeaders,
  roundStart,
  type FinalPodium,
  type SeasonRound,
} from "../api/get-next-round-data";
import { SeasonCalendar } from "./season-calendar";
import { RoundCountdown } from "./round-countdown";
import { TrackFacts, type TrackWinner } from "./track-facts";
import insightStyles from "../season-insights.module.css";
import styles from "./next-round.module.css";
import variantStyles from "./next-round-variants.module.css";

export type UpcomingRound = NonNullable<HomeSummary["nextRound"]>;

const riderName = (name: string | null) =>
  name ? normalizeDisplayName(name) : "--";

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/**
 * The top of the page, as the season titles on Season Analytics: the round itself (class and
 * round number, venue, country and dates) and a live countdown
 * to its first day (00:00 UTC).
 */
export function RoundHero({
  round,
  roundIndex,
  roundsCount,
  waitSince,
}: {
  round: UpcomingRound;
  roundIndex: number | null;
  roundsCount: number | null;
  /** When the wait began: the end of the last completed round before this one, if known. */
  waitSince: string | null;
}) {
  const now = useNow();
  const target = roundStart(round.startDate);
  const parts = Number.isNaN(target) ? null : countdownParts(target, now);
  const since = waitSince
    ? Date.parse(`${waitSince.slice(0, 10)}T23:59:59Z`)
    : Number.NaN;
  return (
    <div className={styles.hero}>
      <div className={styles.heroCard}>
        <span className={styles.heroLabel}>
          {[
            round.competitionClassName ?? "Next round",
            roundIndex != null && roundsCount
              ? `Round ${roundIndex + 1} of ${roundsCount}`
              : round.roundNumber
                ? `Round ${round.roundNumber}`
                : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <span className={styles.heroVenue}>
          {round.venueName ?? round.trackName ?? "Next Round"}
        </span>
        <span className={styles.heroMeta}>
          {[
            formatCountryName(round.countryCode),
            formatDateRange(round.startDate, round.endDate),
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
      <div className={styles.heroCard} data-kind="countdown">
        {!parts ? (
          <>
            <span className={styles.heroLabel}>Starts in</span>
            <span className={styles.heroMeta}>
              Start date not announced yet.
            </span>
          </>
        ) : parts.done ? (
          <>
            <span className={styles.heroLabel}>Starts in</span>
            <span className={styles.heroMeta}>Race weekend under way.</span>
          </>
        ) : (
          <RoundCountdown
            parts={parts}
            now={now}
            since={since}
            target={target}
            venue={round.venueName ?? round.trackName ?? "Next round"}
          />
        )}
      </div>
    </div>
  );
}

/** The track: its name, venue and country, length and average slope, a row each. */
export function TrackSection({ round }: { round: UpcomingRound }) {
  return (
    <Section
      title="Track"
      info="The track of the next round: where it is, how long and how steep."
    >
      <TrackFacts round={round} />
    </Section>
  );
}

/** The win forecast: clean potential, incident/non-finishing risk and simulated win chance. */
export function ForecastSection({
  prediction,
  loading,
  error,
}: {
  prediction: HomePrediction | undefined;
  loading: boolean;
  error: boolean;
}) {
  const items = (prediction?.items ?? []).slice(0, 8);
  return (
    <Section
      title="Win Forecast"
      info="Potential is the rider's estimated clean pace. Risk is the chance of an incident or DNF. Win is the simulated probability of victory among the predicted field; it is not a confirmed start list."
    >
      {loading && !prediction ? (
        <SectionSkeleton label="Win forecast" height={300} />
      ) : error && !prediction ? (
        <TableFeedbackState type="error" compact />
      ) : items.length === 0 ? (
        <TableFeedbackState
          type="empty"
          compact
          label="No forecast yet"
          description="Not enough recent race data."
        />
      ) : (
        <>
          <div className={styles.forecastHeader} aria-hidden="true">
            <span>#</span>
            <span>Rider</span>
            <div className={styles.forecastMetrics}>
              <span title="Estimated clean pace, 0-100; the dashed line">
                <i className={styles.legend} data-kind="potential" />
                Potential
              </span>
              <span title="Chance of an incident or DNF; the grey tick">
                <i className={styles.legend} data-kind="risk" />
                Risk
              </span>
              <span title="Simulated chance of victory; the solid line">
                <i className={styles.legend} data-kind="win" />
                Win
              </span>
            </div>
          </div>
          <ol className={`${styles.list} ${styles.forecastList}`}>
            {items.map((item, index) => {
              const probability = Math.min(
                100,
                Math.max(0, item.winProbability),
              );
              return (
                <li
                  key={item.riderId}
                  style={
                    {
                      "--share": `${probability}%`,
                      "--potential": `${Math.min(100, Math.max(0, item.potential ?? 0))}%`,
                      "--risk": `${Math.min(100, Math.max(0, item.risk ?? 0))}%`,
                    } as CSSProperties
                  }
                >
                  <span className={styles.rank}>{index + 1}</span>
                  <span className={styles.name}>
                    <RiderLink
                      riderId={item.riderId}
                      className={insightStyles.rider}
                    >
                      {riderName(item.fullName)}
                    </RiderLink>
                    <small>
                      {item.teamName ? normalizeDisplayName(item.teamName) : ""}
                    </small>
                  </span>
                  <div className={styles.forecastMetrics}>
                    <span>
                      {item.potential == null
                        ? "--"
                        : formatOneDecimal(item.potential)}
                    </span>
                    <span>
                      {item.risk == null
                        ? "--"
                        : `${formatOneDecimal(item.risk)}%`}
                    </span>
                    <span data-strong="">{formatOneDecimal(probability)}%</span>
                  </div>
                  <span className={styles.lines} aria-hidden="true">
                    <i data-kind="win" />
                    <i data-kind="potential" />
                    <i data-kind="risk" />
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Section>
  );
}

/** The mean of the values, null when there are none. */
const mean = (values: readonly number[]) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;

/**
 * The conditions of every final here: how often each came up, then a row per final, newest
 * first, its conditions as a coloured chip with the winner and the winning time.
 */
export function ConditionsSection({
  winners,
  loading,
}: {
  /** Every edition's final here, oldest first. */
  winners: readonly TrackWinner[];
  loading: boolean;
}) {
  const tally = new Map<string, number>();
  for (const winner of winners) {
    const key = winner.condition ?? "Unknown";
    tally.set(key, (tally.get(key) ?? 0) + 1);
  }
  return (
    <Section
      title="Conditions History"
      info="The track conditions of every final here: how often each came up, then each final, newest first, with its winner and winning time."
    >
      {loading && winners.length === 0 ? (
        <SectionSkeleton label="Conditions history" height={220} />
      ) : winners.length === 0 ? (
        <TableFeedbackState type="empty" compact label="No final recorded" />
      ) : (
        <div className={styles.historyBlock}>
          <ul
            className={styles.conditionTally}
            aria-label="Finals by conditions"
          >
            {[...tally.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([condition, count]) => (
                <li key={condition} data-condition={condition.toLowerCase()}>
                  <span className={variantStyles.conditionChip}>
                    {condition}
                  </span>
                  <span>
                    {count} {count === 1 ? "final" : "finals"}
                  </span>
                </li>
              ))}
          </ul>
          <ol className={variantStyles.conditions}>
            {[...winners].reverse().map((winner) => (
              <li
                key={winner.season}
                data-condition={winner.condition?.toLowerCase() ?? undefined}
              >
                <span className={variantStyles.conditionYear}>
                  {winner.season}
                </span>
                <span className={variantStyles.conditionChip}>
                  {winner.condition ?? "Unknown"}
                </span>
                <span className={variantStyles.conditionWinner}>
                  {winner.name ?? "--"}
                </span>
                <span className={variantStyles.conditionTime}>
                  {formatRaceTime(winner.time)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Section>
  );
}

/**
 * How close the finals here were: the mean margins to second and third, the closest and the
 * biggest win, then a row per final, newest first, with second and third as medal dots on one
 * gap scale for all years.
 */
export function MarginsSection({
  winners,
  loading,
}: {
  /** Every edition's final here, oldest first. */
  winners: readonly TrackWinner[];
  loading: boolean;
}) {
  const gapOf = (winner: TrackWinner, place: number) =>
    winner.podium.find((rider) => rider.position === place)?.gap ?? null;
  const seconds = winners.filter((winner) => gapOf(winner, 2) != null);
  const byMargin = [...seconds].sort(
    (a, b) => (gapOf(a, 2) ?? 0) - (gapOf(b, 2) ?? 0),
  );
  const closest = byMargin[0];
  const biggest = byMargin.at(-1);
  const gaps = winners.flatMap((winner) =>
    [2, 3]
      .map((place) => gapOf(winner, place))
      .filter((gap): gap is number => gap != null),
  );
  const scale = Math.max(...gaps, 0.001);
  const facts = [
    [
      "Avg to 2nd",
      formatGap(mean(seconds.map((winner) => gapOf(winner, 2) ?? 0))),
      "",
    ],
    [
      "Avg to 3rd",
      formatGap(
        mean(
          winners
            .map((winner) => gapOf(winner, 3))
            .filter((gap): gap is number => gap != null),
        ),
      ),
      "",
    ],
    [
      "Closest win",
      closest ? formatGap(gapOf(closest, 2)) : "--",
      closest ? `${closest.name ?? "--"}, ${closest.season}` : "",
    ],
    [
      "Biggest win",
      biggest ? formatGap(gapOf(biggest, 2)) : "--",
      biggest ? `${biggest.name ?? "--"}, ${biggest.season}` : "",
    ],
  ] as const;
  return (
    <Section
      title="Time Margins"
      info="How close the finals here were: the mean margins from the winner to second and third, the closest and the biggest win, then each final with second (silver) and third (bronze) on one gap scale for all years."
    >
      {loading && winners.length === 0 ? (
        <SectionSkeleton label="Time margins" height={220} />
      ) : gaps.length === 0 ? (
        <TableFeedbackState type="empty" compact label="No final recorded" />
      ) : (
        <div className={styles.historyBlock}>
          <dl className={styles.podiumFacts} data-columns="4">
            {facts.map(([label, value, note]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd title={note || undefined}>{value}</dd>
              </div>
            ))}
          </dl>
          <ol className={`${variantStyles.gapRows} ${styles.marginRows}`}>
            {[...winners].reverse().map((winner) => (
              <li key={winner.season}>
                <span className={variantStyles.conditionYear}>
                  {winner.season}
                </span>
                <span className={variantStyles.gapLine}>
                  {winner.podium.map((rider) =>
                    rider.gap == null ? null : (
                      <i
                        key={rider.position}
                        data-place={rider.position ?? undefined}
                        title={`${rider.name ?? "--"} ${rider.position === 1 ? formatRaceTime(winner.time) : formatGap(rider.gap)}`}
                        style={{ left: `${(rider.gap / scale) * 100}%` }}
                      />
                    ),
                  )}
                </span>
                <span
                  className={`${variantStyles.conditionTime} ${styles.marginValues}`}
                >
                  <span data-place="2">{formatGap(gapOf(winner, 2))}</span>
                  <span data-place="3">{formatGap(gapOf(winner, 3))}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Section>
  );
}

/**
 * The track's history as one grid: the riders with podiums here (every winner among them) by
 * edition, newest first, a dot in gold, silver or bronze where they made the podium; a year in the
 * header picks the edition whose column is lit, its winner, conditions, winning margin and time
 * in the line under the grid.
 */
export function HistorySection({
  editions,
  podiums,
  selectedId,
  loading,
  onSelect,
}: {
  editions: readonly SeasonRound[];
  podiums: ReadonlyArray<FinalPodium | undefined>;
  selectedId: string | null;
  loading: boolean;
  onSelect: (roundId: string) => void;
}) {
  const all = podiumLeaders(podiums);
  const winnersFirst = all.filter((leader) => leader.wins > 0);
  const kept = new Set(
    [...winnersFirst, ...all.filter((leader) => leader.wins === 0)]
      .slice(0, Math.max(8, winnersFirst.length))
      .map((leader) => leader.riderId ?? leader.name),
  );
  const leaders = all.filter((leader) =>
    kept.has(leader.riderId ?? leader.name),
  );
  const placeOf = (
    leader: (typeof leaders)[number],
    podium: FinalPodium | undefined,
  ) =>
    podium?.riders.find((rider) =>
      leader.riderId
        ? rider.riderId === leader.riderId
        : rider.fullName === leader.name,
    )?.position ?? null;
  const selectedIndex = editions.findIndex(
    (edition) => edition.roundId === selectedId,
  );
  const selected = editions[selectedIndex];
  const selectedPodium = podiums[selectedIndex];
  const winner = selectedPodium?.riders.find((rider) => rider.position === 1);
  const secondGap =
    selectedPodium?.riders.find((rider) => rider.position === 2)
      ?.finalGapToLeader ?? null;
  return (
    <Section
      title="History Here"
      info="Every rider with a final podium on this track by edition, newest first: gold for a win, silver and bronze for second and third, a faint ring where the rider was not on the podium. Pick a year to see its winner, conditions, winning margin and time."
    >
      {loading && leaders.length === 0 ? (
        <SectionSkeleton label="History here" height={320} />
      ) : editions.length === 0 ? (
        <TableFeedbackState
          type="empty"
          compact
          label="First race on this track"
        />
      ) : (
        <div className={styles.history}>
          <div
            className={styles.matrix}
            style={{ "--editions": editions.length } as CSSProperties}
            role="table"
            aria-label="Podiums here by edition"
          >
            <div className={styles.matrixHead} role="row">
              <span role="columnheader">Rider</span>
              {editions.map((edition) => {
                const active = edition.roundId === selectedId;
                return (
                  <span
                    key={edition.roundId}
                    role="columnheader"
                    data-selected={active || undefined}
                  >
                    <button
                      type="button"
                      className={styles.matrixYear}
                      aria-pressed={active}
                      aria-label={`${edition.season} podium`}
                      onClick={() => onSelect(edition.roundId)}
                    >
                      {`'${String(edition.season).slice(-2)}`}
                    </button>
                  </span>
                );
              })}
              <span role="columnheader">Total</span>
            </div>
            {leaders.map((leader) => (
              <div
                key={leader.riderId ?? leader.name}
                className={styles.matrixRow}
                role="row"
              >
                <span role="rowheader" className={styles.matrixName}>
                  {leader.riderId ? (
                    <RiderLink
                      riderId={leader.riderId}
                      className={insightStyles.rider}
                    >
                      {riderName(leader.name)}
                    </RiderLink>
                  ) : (
                    <span>{riderName(leader.name)}</span>
                  )}
                </span>
                {editions.map((edition, index) => {
                  const place = placeOf(leader, podiums[index]);
                  return (
                    <span
                      key={edition.roundId}
                      role="cell"
                      data-selected={
                        edition.roundId === selectedId || undefined
                      }
                    >
                      <span
                        className={styles.dot}
                        data-place={place ?? undefined}
                        title={`${edition.season}: ${place ? `P${place}` : "no podium"}`}
                      />
                    </span>
                  );
                })}
                <span role="cell" className={styles.matrixTotal}>
                  {leader.podiums}
                </span>
              </div>
            ))}
          </div>
          {selected ? (
            <p className={styles.historyPick}>
              <span className={styles.historyYear}>{selected.season}</span>
              <span className={styles.historyWinner}>
                <span>
                  {riderName(winner?.fullName ?? null)}
                  <small>{selectedPodium?.condition ?? ""}</small>
                </span>
                <span className={styles.historyMargin}>
                  {secondGap == null
                    ? "Winning margin unknown"
                    : `Won by ${formatGap(secondGap)}`}
                </span>
              </span>
              <span className={styles.value}>
                {winner ? formatRaceTime(winner.finalTime) : "--"}
              </span>
            </p>
          ) : null}
        </div>
      )}
    </Section>
  );
}

/** The season's calendar: a column per month with a tile for every week (`season-calendar.tsx`). */
export function CalendarSection({
  season,
  rounds,
  nextRoundId,
  loading,
  error,
}: {
  season: number;
  rounds: readonly SeasonRound[];
  nextRoundId: string;
  loading: boolean;
  error: boolean;
}) {
  const dated = rounds.some((item) => item.startDate);
  return (
    <Section
      title={`${season} Calendar`}
      info="Every round of the season by date; the next one is marked in the brand colour, the completed ones are dimmed."
    >
      {loading ? (
        <SectionSkeleton label="Calendar" height={300} />
      ) : error ? (
        <TableFeedbackState type="error" compact />
      ) : !dated ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <SeasonCalendar rounds={rounds} nextRoundId={nextRoundId} />
      )}
    </Section>
  );
}

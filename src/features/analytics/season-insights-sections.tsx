import { useId, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ComposedChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DetailLink } from "../../components/navigation/detail-navigation";
import { TableFeedbackState } from "../../components/feedback/states";
import { RiderLink } from "../../components/navigation/rider-navigation";
import { SegmentedControl } from "../../components/navigation/segmented-control";
import {
  AppTooltip,
  ChartTooltip,
  TooltipRows,
} from "../../components/overlays/tooltip";
import {
  MetricScatterChart,
  type MetricScatterPoint,
} from "../../components/charts/metric-scatter-chart";
import {
  compareSessionTypesChronologically,
  formatSessionLabel,
} from "../../utils/domain-metadata";
import { formatOneDecimal } from "../../utils/formatters";
import { PlotAreaBlur } from "../../components/charts/plot-area-blur";
import { routes } from "../../config/routes";
import { normalizeDisplayName } from "../../utils/display-name";
import { getRatingTone, ratingToneColors } from "../../utils/rating";
import type {
  InsightRound,
  PointsLostRider,
  SeasonInsights,
} from "./api/get-season-insights";
import {
  battleChart,
  formatMetric,
  impactLevel,
  impactLevels,
  impactScale,
  metricValue,
  roundLabel,
  sectorExtremes,
  sectorMap,
  averageRounds,
  countryPoints,
  heat,
  heatColor,
  leadBars,
  type LeadRow,
  spreadSummary,
  swingBars,
  type SectorMetric,
} from "./season-insights";
import { formatCountryName } from "../../utils/countries";
import { WorldPointsMap, WorldSilhouette } from "./world-points-map";
import { ChevronBackdrop } from "./title-backdrop";
import riderStyles from "../riders/rider-pages.module.css";
import styles from "./season-insights.module.css";
import { Section, SectionSkeleton } from "./analytics-section";
import liveStyles from "../live/components/live-course-chart.module.css";

type Props = { data: SeasonInsights | undefined; loading: boolean };

/**
 * The rider colours of the live timing chart (its fourth, a second gold, left out); the world
 * champion outside the top five gets the chart's default grey.
 */
const riderColors = [1, 2, 3, 5, 6]
  .map((index) => `var(--color-live-chart-rider-${index})`)
  .concat("var(--color-live-chart-rider-default)");

/** Data changes (another season or category) ease into place, as on the live timing chart. */
const chartMotion = {
  isAnimationActive: true,
  animationDuration: 450,
  animationEasing: "ease-out" as const,
};

const name = (value: string) => normalizeDisplayName(value);
const upColor = "var(--color-status-success)";
const downColor = "var(--color-status-error)";
const averageColor = "var(--color-live-chart-rider-1)";
const formatPoints = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

function useRounds(data: SeasonInsights | undefined) {
  return useMemo(
    () => new Map((data?.rounds ?? []).map((round) => [round.roundId, round])),
    [data],
  );
}

/** A rider's name as in the tables: no underline until hover or focus. */
function Rider({ riderId, children }: { riderId: string; children: string }) {
  return (
    <RiderLink riderId={riderId} className={styles.rider}>
      {name(children)}
    </RiderLink>
  );
}

function RoundName({ round }: { round: InsightRound | undefined }) {
  if (!round) return <>--</>;
  return (
    <DetailLink to={routes.round(round.roundId)} className={styles.roundLink}>
      <span className={styles.roundCode}>{roundLabel(round)}</span>
      {round.venue ?? "--"}
    </DetailLink>
  );
}

/**
 * Where a rider dropped out of contention: a short bar across the line in the rider's colour; the
 * line goes on in grey.
 */
function OutMark({
  cx,
  cy,
  color,
}: {
  cx: number | undefined;
  cy: number | undefined;
  color: string;
}) {
  if (cx == null || cy == null) return null;
  return (
    <line
      x1={cx}
      x2={cx}
      y1={cy - 5}
      y2={cy + 5}
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
  );
}

/** Where the title was clinched: a gold dot with a halo on the champion's line. */
function ClinchMark({
  cx,
  cy,
}: {
  cx: number | undefined;
  cy: number | undefined;
}) {
  if (cx == null || cy == null) return null;
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={7}
        fill="var(--color-rating-top)"
        fillOpacity={0.18}
      />
      <circle cx={cx} cy={cy} r={3.5} fill="var(--color-rating-top)" />
    </g>
  );
}

/**
 * The season's titles: the world champion with the UCI rainbow, each championship's overall
 * winner in gold.
 */
export function SeasonTitles({
  data,
  loading,
  patterns,
}: Props & { patterns: boolean }) {
  const rounds = useRounds(data);
  const champions = data?.champions ?? [];
  if (!loading && champions.length === 0) return null;
  return (
    <div className={styles.titles} aria-label="Season titles">
      {loading && champions.length === 0 ? (
        <SectionSkeleton label="Season titles" height={84} />
      ) : (
        champions.map((champion) => (
          <div
            key={`${champion.kind}-${champion.title}`}
            className={styles.title}
            data-kind={champion.kind}
          >
            <span className={styles.titleLabel}>{champion.title}</span>
            <RiderLink
              riderId={champion.riderId}
              className={`${styles.rider} ${styles.titleName}`}
            >
              {name(champion.name)}
            </RiderLink>
            <span className={styles.titleMeta}>
              {[
                champion.countryCode,
                champion.roundId
                  ? rounds.get(champion.roundId)?.venue
                  : "Overall",
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            {!patterns ? null : champion.kind === "world_champion" ? (
              <WorldSilhouette className={styles.titleWorld} />
            ) : champion.kind === "series_champion" ? (
              <ChevronBackdrop />
            ) : null}
            <span className={styles.titleStripes} aria-hidden="true" />
          </div>
        ))
      )}
    </div>
  );
}

/**
 * Running points of a championship's top five over its calendar. A ringed cross marks the round
 * after which a rider could no longer win and their line is dashed from there; a dotted gold line
 * marks where the title was clinched.
 */
export function ChampionshipBattle({ data, loading }: Props) {
  const championships = data?.championships ?? [];
  const [selected, setSelected] = useState<string | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const championship =
    championships.find((item) => item.pointsSystemId === selected) ??
    championships[0];
  const chart = useMemo(
    () =>
      championship
        ? battleChart(
            championship,
            data?.rounds ?? [],
            5,
            (data?.champions ?? [])
              .filter((champion) => champion.kind === "world_champion")
              .map((champion) => champion.riderId),
          )
        : null,
    [championship, data],
  );

  return (
    <Section
      title="Championship Battle"
      info="Running points of the top five and the season's world champion after every round. A bar across a line marks where that rider could no longer win (the line goes on in grey); a gold dot marks where the title was clinched."
      actions={
        championships.length > 1 ? (
          <SegmentedControl
            label="Championship"
            options={championships.map((item) => ({
              value: item.pointsSystemId,
              label: item.name,
            }))}
            value={championship?.pointsSystemId ?? ""}
            onChange={setSelected}
          />
        ) : null
      }
    >
      {loading && !chart ? (
        <SectionSkeleton label="Championship Battle" />
      ) : !chart || chart.riders.length === 0 ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <div className={styles.battle}>
          <div ref={chartRef} className={styles.battleChart}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chart.rows}
                margin={{ top: 4, right: 20, bottom: 4, left: 0 }}
                accessibilityLayer={false}
              >
                <PlotAreaBlur />
                <CartesianGrid className={liveStyles.grid} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={12}
                  tick={{ className: liveStyles.tick }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  tickCount={6}
                  tick={{ className: liveStyles.tick }}
                />
                <Tooltip
                  cursor={{ stroke: "var(--color-border-default)" }}
                  isAnimationActive={false}
                  content={({ active, payload, coordinate, label }) => {
                    const row = payload?.[0]?.payload as
                      Record<string, number | string | null> | undefined;
                    if (!active || !row) return null;
                    const round = data?.rounds.find(
                      (item) => item.roundId === row.roundId,
                    );
                    const lines = chart.riders
                      .map((rider) => ({
                        rider,
                        total: (row[rider.riderId] ??
                          row[`${rider.riderId}:out`]) as number | null,
                        note:
                          rider.champion &&
                          chart.clinchedAfter?.roundId === row.roundId
                            ? " · Title clinched"
                            : rider.eliminatedAfter?.roundId === row.roundId
                              ? " · Out of contention"
                              : "",
                      }))
                      .filter((item) => item.total != null)
                      .sort((a, b) => b.total! - a.total!);
                    if (lines.length === 0) return null;
                    return (
                      <ChartTooltip
                        active={active}
                        coordinate={coordinate}
                        containerRef={chartRef}
                        label={`${label} · ${round?.venue ?? ""}`}
                        content={
                          <TooltipRows
                            rows={lines.map(
                              ({ rider, total, note }) =>
                                `${name(rider.name)}: ${total}${note}`,
                            )}
                          />
                        }
                      />
                    );
                  }}
                />
                {chart.riders.flatMap((rider, index) => [
                  <Line
                    key={rider.riderId}
                    dataKey={rider.riderId}
                    stroke={riderColors[index]}
                    strokeWidth={1}
                    // As in the live timing: the leader solid, everyone else dashed.
                    {...(index > 0 ? { strokeDasharray: "4 5" } : {})}
                    dot={(props: {
                      cx?: number;
                      cy?: number;
                      index?: number;
                      payload?: { roundId?: string };
                    }) =>
                      rider.champion &&
                      props.payload?.roundId ===
                        chart.clinchedAfter?.roundId ? (
                        <ClinchMark
                          key={`${rider.riderId}-${props.index}`}
                          cx={props.cx}
                          cy={props.cy}
                        />
                      ) : (
                        <g key={`${rider.riderId}-${props.index}`} />
                      )
                    }
                    activeDot={{ r: 3, strokeWidth: 0 }}
                    connectNulls={false}
                    {...chartMotion}
                  />,
                  <Line
                    key={`${rider.riderId}:out`}
                    dataKey={`${rider.riderId}:out`}
                    stroke="var(--color-text-tertiary)"
                    strokeOpacity={0.6}
                    strokeWidth={1}
                    strokeDasharray="1 4"
                    dot={(props: {
                      cx?: number;
                      cy?: number;
                      index?: number;
                      payload?: { roundId?: string };
                    }) =>
                      props.payload?.roundId ===
                      rider.eliminatedAfter?.roundId ? (
                        <OutMark
                          key={`${rider.riderId}-${props.index}`}
                          cx={props.cx}
                          cy={props.cy}
                          color={riderColors[index]!}
                        />
                      ) : (
                        <g key={`${rider.riderId}-${props.index}`} />
                      )
                    }
                    activeDot={{ r: 2.5, strokeWidth: 0 }}
                    connectNulls={false}
                    {...chartMotion}
                  />,
                ])}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <ol className={styles.battleLegend}>
            {chart.riders.map((rider, index) => (
              <li key={rider.riderId}>
                <span
                  className={styles.swatch}
                  style={{ background: riderColors[index] }}
                  aria-hidden="true"
                />
                <Rider riderId={rider.riderId}>{rider.name}</Rider>
                <span className={styles.legendTotal}>{rider.total}</span>
                <span
                  className={styles.legendStatus}
                  data-champion={rider.champion || undefined}
                  data-world={rider.worldChampion || undefined}
                >
                  {[
                    rider.worldChampion ? "World Champion" : null,
                    rider.champion
                      ? championship!.complete
                        ? "Champion"
                        : "Title clinched"
                      : rider.eliminatedAfter
                        ? rider.eliminatedAfter.roundId === chart.lastRoundId
                          ? "Lost at the final round"
                          : `Out after ${roundLabel(rider.eliminatedAfter)}`
                        : "In contention",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Section>
  );
}

/** A points axis from 0 to the next round hundred (or fifty) above the best haul, in four steps. */
function pointsScale(values: number[]) {
  const top = Math.max(0, ...values);
  const step = top > 200 ? 100 : 50;
  const maximum = Math.max(step, Math.ceil(top / step) * step);
  return {
    domain: [0, maximum] as [number, number],
    ticks: Array.from({ length: 5 }, (_, index) => (maximum * index) / 4),
  };
}

/**
 * Each rider's best single round (championship points, qualifying and final together) against
 * their season rating, as the scatter charts on a rider's page.
 */
/** The rating axis of Peak Performance: the whole 0–100 range on round ticks. */
const ratingScale = {
  domain: [0, 100] as [number, number],
  ticks: [0, 25, 50, 75, 100],
};

export function PeakPerformancePanel({ data, loading }: Props) {
  const rounds = useRounds(data);
  const points: MetricScatterPoint[] = (data?.peakPerformances ?? []).flatMap(
    (peak) => {
      // The season rating comes with each peak (the ranking's, from the same API response).
      const rating = peak.rating;
      if (rating == null) return [];
      const round = rounds.get(peak.roundId);
      return [
        {
          id: peak.riderId,
          label: name(peak.name),
          x: peak.points,
          y: rating,
          // Coloured like the rating in the ranking.
          color: ratingToneColors[getRatingTone(rating)],
          detail: `${peak.points} pts · ${roundLabel(round)} ${round?.venue ?? ""}${peak.finalPosition ? ` (P${peak.finalPosition})` : ""} · Rating ${formatOneDecimal(rating)}`,
        },
      ];
    },
  );
  return (
    <Section
      title="Peak Performance"
      info="One dot per rider: across, the championship points of their best single round (qualifying and final together); up, their season rating (0–100), coloured as in the ranking."
    >
      {loading && !data ? (
        <SectionSkeleton label="Peak Performance" />
      ) : (
        <div className={styles.scatterChart}>
          <MetricScatterChart
            title="Peak Performance"
            xLabel="Points"
            yLabel="Rating"
            showAxisLabels={false}
            points={points}
            height={300}
            xScale={pointsScale(points.map((point) => point.x))}
            yScale={ratingScale}
          />
        </div>
      )}
    </Section>
  );
}

/** Finals ranked by how close the top ten finished, as a share of the winning time. */
/** Closest finals in the rating palette's top colours, the most spread out in its lowest. */
const competitiveTones = [
  ratingToneColors.top,
  ratingToneColors.veryHigh,
  ratingToneColors.high,
  ratingToneColors.medium,
  ratingToneColors.low,
];
function competitiveColor(rank: number, count: number) {
  const step = Math.min(
    competitiveTones.length - 1,
    Math.floor((rank / Math.max(1, count)) * competitiveTones.length),
  );
  return competitiveTones[step]!;
}

export function CompetitivenessPanel({ data, loading }: Props) {
  const rounds = useRounds(data);
  const ranked = [...(data?.competitiveness ?? [])]
    .filter((item) => item.top10GapPercent != null)
    .sort((a, b) => a.top10GapPercent! - b.top10GapPercent!);
  const widest = Math.max(0, ...ranked.map((item) => item.top10GapPercent!));
  return (
    <Section
      title="Most Competitive Round"
      info="Finals ranked by the gap from the winner to 10th place, as a share of the winning time: the shorter the bar, the closer the field. Seconds and winning margin on hover over the bar."
    >
      {loading && ranked.length === 0 ? (
        <SectionSkeleton label="Most Competitive Round" />
      ) : ranked.length === 0 ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <ol className={styles.bars}>
          {ranked.map((item, index) => (
            <li
              key={item.roundId}
              style={
                {
                  "--bar-color": competitiveColor(index, ranked.length),
                } as CSSProperties
              }
            >
              <span className={styles.barLabel}>
                <RoundName round={rounds.get(item.roundId)} />
              </span>
              <AppTooltip
                label={`${roundLabel(rounds.get(item.roundId))} ${rounds.get(item.roundId)?.venue ?? ""}`}
                content={
                  <TooltipRows
                    rows={[
                      `Winner to 10th: ${item.top10Gap?.toFixed(2) ?? "--"} s`,
                      `Share of winning time: ${item.top10GapPercent?.toFixed(2) ?? "--"}%`,
                      `Winning margin: ${item.winningMargin?.toFixed(3) ?? "--"} s`,
                    ]}
                  />
                }
              >
                <span className={styles.barTrack} tabIndex={0}>
                  <span
                    style={{
                      width: `${(item.top10GapPercent! / widest) * 100}%`,
                    }}
                  />
                </span>
              </AppTooltip>
              <span className={styles.barValue}>
                {item.top10GapPercent?.toFixed(1)}%
              </span>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

/**
 * Places gained or lost from the last ranked session before the final to the final, drawn as the
 * Final Pace − Pre-Final Pace chart on a rider's page: bars from one zero line, green up, red down,
 * with the change by the zero line.
 */
function SwingChart({
  bars,
  slanted = false,
}: {
  /** One bar per row; a row without a value (no final that round) stays empty. */
  bars: Array<{
    key: string;
    label: string;
    change: number | null;
    tooltip: { label: string; rows: string[] } | null;
  }>;
  slanted?: boolean;
}) {
  const chartRef = useRef<HTMLDivElement>(null);
  // A symmetric axis on round numbers: up to the next multiple of four, five ticks.
  const reach =
    Math.ceil(
      Math.max(4, ...bars.map((bar) => Math.abs(bar.change ?? 0))) / 4,
    ) * 4;
  return (
    <div ref={chartRef} className={riderStyles.pressureDeltaChart}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={bars}
          margin={{ top: 18, right: 8, bottom: 0, left: 0 }}
          accessibilityLayer={false}
        >
          <PlotAreaBlur />
          <CartesianGrid className={riderStyles.pressureChartGrid} />
          <XAxis
            dataKey="label"
            height={slanted ? 58 : 40}
            interval={0}
            tickLine={false}
            axisLine={false}
            tickMargin={slanted ? 6 : 12}
            {...(slanted ? { angle: -35, textAnchor: "end" as const } : {})}
            tick={{ className: riderStyles.pressureChartTick }}
          />
          <YAxis
            domain={[-reach, reach]}
            ticks={[-reach, -reach / 2, 0, reach / 2, reach]}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            width={38}
            tick={{ className: riderStyles.pressureChartTick }}
          />
          <ReferenceLine y={0} className={riderStyles.pressureZeroLine} />
          {bars
            .filter((bar) => bar.change === 0)
            .map((bar) => (
              // No change: a dot on the zero line instead of a bar.
              <ReferenceDot
                key={bar.key}
                x={bar.label}
                y={0}
                r={2.5}
                fill="var(--color-text-secondary)"
                stroke="none"
                label={{
                  value: "= 0",
                  position: "top",
                  className: styles.swingLabel,
                }}
              />
            ))}
          <Tooltip
            cursor={false}
            isAnimationActive={false}
            content={({ active, payload, coordinate }) => {
              const row = payload?.[0]?.payload as
                (typeof bars)[number] | undefined;
              if (!active || !row?.tooltip) return null;
              return (
                <ChartTooltip
                  active
                  coordinate={coordinate}
                  containerRef={chartRef}
                  label={row.tooltip.label}
                  content={<TooltipRows rows={row.tooltip.rows} />}
                />
              );
            }}
          />
          <Bar
            dataKey="change"
            maxBarSize={24}
            radius={1}
            activeBar={false}
            {...chartMotion}
          >
            <LabelList dataKey="change" content={SwingLabel} />
            {bars.map((bar) => {
              const color =
                (bar.change ?? 0) >= 0
                  ? "var(--color-status-success)"
                  : "var(--color-status-error)";
              return (
                <Cell
                  key={bar.key}
                  fill={color}
                  stroke={color}
                  fillOpacity={0.58}
                  strokeOpacity={0.95}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * The riders who gained or lost the most places in the final over the season (median of their finals), against
 * their last ranked session before it.
 */
export function PositionSwingsPanel({ data, loading }: Props) {
  const swings = swingBars(
    (data?.positionSwings ?? []).map((rider) => ({
      ...rider,
      change: rider.median,
    })),
    4,
  );
  return (
    <Section
      title="Final vs Pre-Final"
      info="Riders who gained (green) or lost (red) the most places in the final over the season (median of their finals), against their last ranked session before it (semi-final, Q2 or Q1). At least three finals."
    >
      {loading && swings.length === 0 ? (
        <SectionSkeleton label="Final vs Pre-Final" />
      ) : swings.length === 0 ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <SwingChart
          slanted
          bars={swings.map((rider) => ({
            key: rider.riderId,
            label: name(rider.name).split(" ").at(-1) ?? "",
            change: rider.median,
            tooltip: {
              label: name(rider.name),
              rows: [
                `Median: ${rider.median > 0 ? "+" : ""}${rider.median} places`,
                `Total: ${rider.total > 0 ? "+" : ""}${rider.total} over ${rider.finals} finals`,
              ],
            },
          }))}
        />
      )}
    </Section>
  );
}

/**
 * The overall champion (or the leader while the season runs) round by round: two bars per round,
 * their margin over the rider second after it and the points they scored in it.
 */
type CandleShapeProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: LeadRow;
  /** Another round is hovered: this candle steps back. */
  dimmed?: boolean;
};

/**
 * The points candle: a filled body from the total before the round to after it, and a wick up to
 * the most the round could give.
 */
function PointsCandle({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
  dimmed,
}: CandleShapeProps) {
  if (!payload) return null;
  const [low, high] = payload.candle;
  const span = high - low;
  const bodyHeight = span > 0 ? (height * payload.gained) / span : 0;
  const centre = x + width / 2;
  return (
    <g
      opacity={dimmed ? 0.35 : 1}
      style={{ transition: "opacity 150ms ease-out" }}
    >
      <line
        x1={centre}
        x2={centre}
        y1={y}
        y2={y + height}
        stroke={upColor}
        strokeOpacity={0.7}
        strokeWidth={1}
      />
      {bodyHeight > 0 ? (
        <rect
          x={x}
          y={y + height - bodyHeight}
          width={width}
          height={Math.max(1, bodyHeight)}
          fill={upColor}
          fillOpacity={0.85}
        />
      ) : (
        <line
          x1={x}
          x2={x + width}
          y1={y + height}
          y2={y + height}
          stroke={upColor}
          strokeWidth={1.5}
        />
      )}
    </g>
  );
}

/** The lead candle: a hollow body between the second rider's total and the champion's. */
function LeadCandle({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
  dimmed,
}: CandleShapeProps) {
  if (!payload) return null;
  const color = payload.lead >= 0 ? upColor : downColor;
  return (
    <rect
      opacity={dimmed ? 0.35 : 1}
      style={{ transition: "opacity 150ms ease-out" }}
      x={x + 0.75}
      y={y}
      width={Math.max(0, width - 1.5)}
      height={Math.max(1, height)}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={1.5}
    />
  );
}

export function ChampionLeadPanel({ data, loading }: Props) {
  const chartRef = useRef<HTMLDivElement>(null);
  const championship = data?.championships[0];
  const [hovered, setHovered] = useState<string | null>(null);
  const averageId = useId().replace(/:/g, "");
  const lead = useMemo(
    () => (championship ? leadBars(championship, data?.rounds ?? []) : null),
    [championship, data],
  );
  const rounds = useRounds(data);
  return (
    <Section
      title={lead ? name(lead.name) : "Overall Champion"}
      info={`${championship?.name ?? "The championship"} ${championship?.complete ? "champion" : "leader"} round by round, on the points axis: a hollow candle from the second rider's total to theirs (green ahead, red behind) and a filled one from their total before the round to after it, its wick reaching the most the round could give. The gold line is the moving average of their total over the last three rounds; the dashed line is their current total.`}
    >
      {loading && !data ? (
        <SectionSkeleton label="Overall champion" />
      ) : !lead || lead.rows.length === 0 ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <div className={styles.leadChart}>
          <div ref={chartRef} className={riderStyles.pressureDeltaChart}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={lead.rows}
                margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                barCategoryGap="30%"
                barGap={2}
                onMouseMove={(state) =>
                  setHovered(
                    state.activeLabel == null
                      ? null
                      : String(state.activeLabel),
                  )
                }
                onMouseLeave={() => setHovered(null)}
                accessibilityLayer={false}
              >
                <defs>
                  <linearGradient id={averageId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={averageColor}
                      stopOpacity={0.22}
                    />
                    <stop
                      offset="100%"
                      stopColor={averageColor}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <PlotAreaBlur />
                <CartesianGrid className={riderStyles.pressureChartGrid} />
                <XAxis
                  dataKey="label"
                  height={40}
                  interval={0}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={12}
                  tick={{ className: riderStyles.pressureChartTick }}
                />
                <YAxis
                  orientation="right"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  width={42}
                  allowDecimals={false}
                  tick={{ className: riderStyles.pressureChartTick }}
                />
                <ReferenceLine
                  y={lead.rows.at(-1)!.total}
                  stroke={upColor}
                  strokeOpacity={0.6}
                  strokeDasharray="2 3"
                />
                <Tooltip
                  cursor={{
                    fill: "var(--color-text-primary)",
                    fillOpacity: 0.05,
                  }}
                  isAnimationActive={false}
                  content={({ active, payload, coordinate }) => {
                    const row = payload?.[0]?.payload as LeadRow | undefined;
                    if (!active || !row) return null;
                    const round = rounds.get(row.roundId);
                    return (
                      <ChartTooltip
                        active
                        coordinate={coordinate}
                        containerRef={chartRef}
                        label={`${row.label} · ${round?.venue ?? ""}`}
                        content={
                          <TooltipRows
                            rows={[
                              `Total: ${formatPoints(row.total)} pts`,
                              `Lead over 2nd: ${row.lead > 0 ? "+" : ""}${formatPoints(row.lead)} pts`,
                              `Points this round: +${formatPoints(row.gained)} of ${formatPoints(row.high - row.gainedBar[0])}`,
                              `MA ${averageRounds}: ${formatPoints(Math.round(row.average))} pts`,
                            ]}
                          />
                        }
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="leadBar"
                  name="Lead over 2nd"
                  maxBarSize={18}
                  shape={(props: CandleShapeProps) => (
                    <LeadCandle
                      {...props}
                      dimmed={
                        hovered != null && props.payload?.label !== hovered
                      }
                    />
                  )}
                  activeBar={false}
                  {...chartMotion}
                />
                <Bar
                  dataKey="candle"
                  name="Points this round"
                  maxBarSize={18}
                  shape={(props: CandleShapeProps) => (
                    <PointsCandle
                      {...props}
                      dimmed={
                        hovered != null && props.payload?.label !== hovered
                      }
                    />
                  )}
                  activeBar={false}
                  {...chartMotion}
                />
                <Area
                  dataKey="average"
                  name={`MA ${averageRounds}`}
                  type="monotone"
                  stroke={averageColor}
                  strokeWidth={1.25}
                  fill={`url(#${averageId})`}
                  fillOpacity={1}
                  dot={false}
                  activeDot={{ r: 3.5, strokeWidth: 0, fill: averageColor }}
                  className={styles.averageLine}
                  {...chartMotion}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <ul className={styles.levels} aria-label="Candles">
            <li>
              <span
                className={styles.levelSwatch}
                style={{
                  background: "transparent",
                  boxShadow: `inset 0 0 0 1.5px ${upColor}`,
                }}
                aria-hidden="true"
              />
              <span
                className={styles.levelSwatch}
                style={{
                  background: "transparent",
                  boxShadow: `inset 0 0 0 1.5px ${downColor}`,
                }}
                aria-hidden="true"
              />
              Lead over 2nd
            </li>
            <li>
              <span
                className={styles.levelSwatch}
                style={{ background: upColor }}
                aria-hidden="true"
              />
              Points this round, wick to the most on offer
            </li>
            <li>
              <span
                className={styles.averageSwatch}
                style={{ background: averageColor }}
                aria-hidden="true"
              />
              MA {averageRounds}: average total of the last {averageRounds}{" "}
              rounds
            </li>
          </ul>
        </div>
      )}
    </Section>
  );
}

/**
 * The change under a climb's bar and over a drop's, by the zero line: an arrow and the places, in
 * the bar's colour.
 */
function SwingLabel(props: {
  x?: number | string | undefined;
  y?: number | string | undefined;
  width?: number | string | undefined;
  height?: number | string | undefined;
  value?: unknown;
}) {
  const x = Number(props.x ?? 0);
  const y = Number(props.y ?? 0);
  const width = Number(props.width ?? 0);
  const height = Number(props.height ?? 0);
  if (props.value == null) return null;
  const value = Number(props.value);
  if (value === 0) return null;
  const top = Math.min(y, y + height);
  const bottom = Math.max(y, y + height);
  const up = value > 0;
  return (
    <text
      x={x + width / 2}
      y={up ? bottom + 14 : top - 6}
      textAnchor="middle"
      className={styles.swingLabel}
      data-direction={up ? "up" : "down"}
    >
      {`${up ? "↑" : "↓"} ${Number.isInteger(value) ? Math.abs(value) : Math.abs(value).toFixed(1)}`}
    </text>
  );
}

/**
 * Field Spread of the whole season as one line: the average gap to the winner at the podium and
 * at a sixth, a third and two thirds of every final, over a soft fill.
 */
export function SeasonFieldSpread({ data, loading }: Props) {
  const rounds = useRounds(data);
  const rows = useMemo(() => spreadSummary(data?.fieldSpreads ?? []), [data]);
  const chartRef = useRef<HTMLDivElement>(null);
  const gradientId = useId();
  const empty = !rows.some((row) => row.rounds > 0);
  return (
    <Section
      title="Field Spread"
      info="Average gap to the winner over every final of the season at the podium (P3) and at a sixth, a third and two thirds of the classified field. The tooltip shows the closest and widest round."
    >
      {loading && !data ? (
        <SectionSkeleton label="Field Spread" />
      ) : empty ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <div ref={chartRef} className={riderStyles.pressureDeltaChart}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={rows}
              margin={{ top: 18, right: 24, bottom: 0, left: 0 }}
              accessibilityLayer={false}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--color-chart-pre-final)"
                    stopOpacity={0.24}
                  />
                  <stop
                    offset="70%"
                    stopColor="var(--color-chart-pre-final)"
                    stopOpacity={0.06}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--color-chart-pre-final)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <PlotAreaBlur />
              <CartesianGrid className={riderStyles.pressureChartGrid} />
              <XAxis
                dataKey="slot"
                height={40}
                interval={0}
                tickLine={false}
                axisLine={false}
                tickMargin={12}
                tick={{ className: riderStyles.pressureChartTick }}
              />
              <YAxis
                domain={[0, "auto"]}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                width={38}
                unit=" s"
                tick={{ className: riderStyles.pressureChartTick }}
              />
              <Tooltip
                cursor={false}
                isAnimationActive={false}
                content={({ active, payload, coordinate }) => {
                  const row = payload?.[0]?.payload as
                    (typeof rows)[number] | undefined;
                  if (
                    !active ||
                    !row ||
                    row.average == null ||
                    row.slot === "Winner"
                  )
                    return null;
                  return (
                    <ChartTooltip
                      active
                      coordinate={coordinate}
                      containerRef={chartRef}
                      label={`${row.slot} · ${row.rounds} finals`}
                      content={
                        <TooltipRows
                          rows={[
                            `Average: +${row.average.toFixed(2)} s`,
                            `Closest: +${row.min!.gap.toFixed(2)} s · ${roundLabel(rounds.get(row.min!.roundId))}`,
                            `Widest: +${row.max!.gap.toFixed(2)} s · ${roundLabel(rounds.get(row.max!.roundId))}`,
                          ]}
                        />
                      }
                    />
                  );
                }}
              />
              <Area
                dataKey="average"
                type="linear"
                stroke="var(--color-chart-pre-final)"
                fill={`url(#${gradientId})`}
                fillOpacity={1}
                strokeWidth={1.5}
                dot={{
                  r: 3,
                  strokeWidth: 0,
                  fill: "var(--color-chart-pre-final)",
                }}
                activeDot={{ r: 4.5 }}
                {...chartMotion}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Section>
  );
}

/**
 * Sector Impact Map: a tile per sector of every round of the championship's series and every
 * ranked session at once (the final first, then the qualifying sessions), shaded by how far apart
 * the riders were in it (P90 − P10 as a share of the median sector time) on one scale for the
 * season. Values show on hover only.
 */
export function SectorImpactMap({ data, loading }: Props) {
  const metric: SectorMetric = "relative";
  const map = useMemo(() => {
    // Only the rounds of the series (the first championship's calendar), when there is one.
    const series = new Set(data?.championships[0]?.roundIds ?? []);
    const rounds = (data?.rounds ?? []).filter(
      (round) => series.size === 0 || series.has(round.roundId),
    );
    // The final first, then the other sessions in running order (Q1, Q2…).
    const sessions = (data?.sectorImpact.sessions ?? [])
      .map((item) => item.code)
      .sort((a, b) =>
        a === "final"
          ? -1
          : b === "final"
            ? 1
            : compareSessionTypesChronologically(a, b),
      );
    return sectorMap(rounds, data?.sectorImpact.cells ?? [], sessions);
  }, [data]);
  const cells = map.rows.flatMap((row) =>
    row.cells.filter((cell) => cell != null),
  );
  const values = cells
    .map((cell) => metricValue(cell, metric))
    .filter((value): value is number => value != null);
  const scale = impactScale(values);
  const top = sectorExtremes(cells, metric)?.highest.cell;
  const columns = map.columns.map((column) => ({
    ...column,
    label: `S${column.sector} ${formatSessionLabel(column.session, "abbreviation")}`,
  }));

  return (
    <Section
      title="Sector Impact Map"
      info="Every ranked session of every round of the series, by sector: S1 F is sector 1 of the final, S1 Q1 of Q1. Shading: the spread of sector times (P90 − P10) relative to the median sector time, on one scale for the season. The highest sector is framed; values on hover."
    >
      {loading && map.rows.length === 0 ? (
        <SectionSkeleton label="Sector Impact Map" />
      ) : map.rows.length === 0 ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <div className={styles.sectorMap}>
          <div
            className={styles.sectorGrid}
            style={{
              gridTemplateColumns: `32px repeat(${columns.length}, minmax(16px, 1fr))`,
            }}
            role="table"
            aria-label="Sector impact by round and session"
          >
            <div role="row" className={styles.gridRow}>
              <span role="columnheader" />
              {columns.map((column) => (
                <span
                  key={column.label}
                  role="columnheader"
                  className={styles.gridHead}
                  title={formatSessionLabel(column.session)}
                >
                  {column.label}
                </span>
              ))}
            </div>
            {map.rows.map((row) => (
              <div
                key={row.round.roundId}
                role="row"
                className={styles.gridRow}
              >
                <span
                  role="rowheader"
                  className={styles.gridRound}
                  title={row.round.venue ?? undefined}
                >
                  {roundLabel(row.round)}
                </span>
                {row.cells.map((cell, index) => {
                  const slot = columns[index]!.label;
                  const value = cell ? metricValue(cell, metric) : null;
                  if (!cell || value == null)
                    return (
                      <span
                        key={index}
                        role="cell"
                        className={styles.tile}
                        data-missing
                        aria-label={`${slot}: no data`}
                      />
                    );
                  const level = impactLevel(value, scale);
                  return (
                    <span key={index} role="cell" className={styles.tileCell}>
                      <AppTooltip
                        label={`${roundLabel(row.round)} ${row.round.venue ?? ""} · ${slot}`}
                        content={
                          <TooltipRows
                            rows={[
                              `Impact ${cell.impact.toFixed(3)} s`,
                              `Relative ${cell.relativeImpact.toFixed(2)}%`,
                              `Position ${cell.positionImpact?.toFixed(2) ?? "--"}`,
                              `${cell.riders} riders · ${impactLevels[level]}`,
                            ]}
                          />
                        }
                      >
                        <span
                          className={styles.tile}
                          data-level={level}
                          data-top={cell === top || undefined}
                          tabIndex={0}
                          aria-label={`${slot}: ${formatMetric(value, metric)}`}
                        />
                      </AppTooltip>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className={styles.mapFooter}>
            <ul className={styles.levels} aria-label="Impact levels">
              {impactLevels.map((label, index) => (
                <li key={label}>
                  <span
                    className={styles.levelSwatch}
                    data-level={index}
                    aria-hidden="true"
                  />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Section>
  );
}

/** How many countries the list beside the world map names. */
const listedCountries = 8;

/**
 * The championship's points by rider nationality on a world map: the more points a country's
 * riders scored, the stronger its colour; the leading countries listed beside it.
 */
export function CountryPointsPanel({ data, loading }: Props) {
  const championship = data?.championships[0];
  const countries = useMemo(
    () => (championship ? countryPoints(championship) : []),
    [championship],
  );
  const max = countries[0]?.points ?? 0;
  return (
    <Section
      title="Points by Country"
      info={`${championship?.name ?? "The championship"} points of every rider added up by nationality. The more points, the stronger the country's colour (on a square-root scale, so smaller totals still show); details on hover. The leading countries are listed on the right.`}
    >
      {loading && !data ? (
        <SectionSkeleton label="Points by country" height={360} />
      ) : countries.length === 0 ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <div className={styles.countryLayout}>
          <div className={styles.countryMap}>
            <WorldPointsMap countries={countries} />
            <div className={styles.mapLegend} aria-hidden="true">
              <span>0</span>
              <span className={styles.mapLegendRamp} />
              <span>{formatPoints(max)} pts</span>
            </div>
          </div>
          <ol className={styles.countryList}>
            {countries.slice(0, listedCountries).map((country, index) => (
              <li
                key={country.iso ?? country.code}
                style={
                  {
                    "--fill": heatColor(heat(country.points, max)),
                    "--share": `${max > 0 ? (country.points / max) * 100 : 0}%`,
                  } as CSSProperties
                }
              >
                <span className={styles.countryRank}>{index + 1}</span>
                <span className={styles.countryName}>
                  <span className={styles.countryCode}>{country.code}</span>
                  {formatCountryName(country.code)}
                </span>
                <span className={styles.countryValue}>
                  {formatPoints(country.points)}
                </span>
                <span className={styles.countryBar} aria-hidden="true" />
              </li>
            ))}
          </ol>
        </div>
      )}
    </Section>
  );
}

const listedLosers = 8;
/** The leader's bars beside the selected rider's: violet, as the World Cup sash, so they stand apart. */
const leaderScoredColor = "#8d5ad6";
const leaderLostColor = "#dcc6ff";

/** Where a rider stood at the split and where they ended: "P3 at split 2 → P26" or "→ DNF". */
function incidentLabel(incident: PointsLostRider["incidents"][number]) {
  return `P${incident.splitPosition} at split ${incident.split} → ${incident.finalPosition != null ? `P${incident.finalPosition}` : (incident.status ?? "DNF")}`;
}

type LostRow = {
  key: string;
  label: string;
  scored: number | null;
  lost: number | null;
  leaderScored: number | null;
  leaderLost: number | null;
  tooltip: { label: string; rows: string[] };
};

/** One rider's points in a final: scored, and lost with where they stood and ended. */
function finalRows(rider: PointsLostRider, roundId: string, prefix = "") {
  const final = rider.finals.find((item) => item.roundId === roundId);
  const incident = rider.incidents.find((item) => item.roundId === roundId);
  if (!final) return [`${prefix}No final`];
  return [
    `${prefix}Scored: ${formatPoints(final.scored)} pts`,
    ...(incident
      ? [
          `${prefix}Lost: ${formatPoints(incident.lost)} pts (${incidentLabel(incident)})`,
        ]
      : []),
  ];
}

/**
 * Every completed round of the calendar for one rider, and the championship leader beside: the
 * points scored and lost in each final.
 */
function lostRows(
  rider: PointsLostRider,
  leader: PointsLostRider | null,
  roundIds: readonly string[],
  rounds: Map<string, InsightRound>,
): LostRow[] {
  const at = (item: PointsLostRider | null, roundId: string) =>
    item?.finals.find((final) => final.roundId === roundId);
  return roundIds
    .filter((roundId) => rounds.get(roundId)?.completed)
    .map((roundId) => {
      const index = roundIds.indexOf(roundId) + 1;
      const final = at(rider, roundId);
      const leaderFinal = at(leader, roundId);
      return {
        key: roundId,
        label: `R${index}`,
        scored: final ? final.scored : null,
        lost: final && final.lost > 0 ? final.lost : null,
        leaderScored: leaderFinal ? leaderFinal.scored : null,
        leaderLost:
          leaderFinal && leaderFinal.lost > 0 ? leaderFinal.lost : null,
        tooltip: {
          label: `R${index} ${rounds.get(roundId)?.venue ?? ""}`.trim(),
          rows: [
            ...finalRows(rider, roundId),
            ...(leader
              ? finalRows(leader, roundId, `${name(leader.name)}: `)
              : []),
          ],
        },
      };
    });
}

/**
 * The championship points thrown away in finals: riders placed high at a split (the second or
 * later) who then dropped a long way or did not finish. A list of the riders who lost the most;
 * the selected one (the first by default) is shown round by round, each final a bar of the
 * points scored (green) topped by those lost (red).
 */
export function PointsLostPanel({ data, loading }: Props) {
  const rounds = useRounds(data);
  const chartRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const championship = data?.championships[0];
  const riders = (data?.pointsLost ?? []).slice(0, listedLosers);
  const rider = riders.find((item) => item.riderId === selected) ?? riders[0];
  const max = riders[0]?.total ?? 0;
  // The championship leader's bars stand beside the selected rider's, unless it is them.
  const leader =
    data?.pointsLostLeader && data.pointsLostLeader.riderId !== rider?.riderId
      ? data.pointsLostLeader
      : null;
  const rows = rider
    ? lostRows(rider, leader, championship?.roundIds ?? [], rounds)
    : [];
  return (
    <Section
      title="Points Lost"
      info={`${championship?.name ?? "Championship"} points lost in finals to a crash or a fade. At every split from the second on, each rider is ranked by split time against the whole final; their best place there is what they were on course for, worth the points the rider who finished in that place scored. A final counts when they then dropped at least three places or did not finish. Pick a rider to see every round: green is the points scored in the final, red those lost; the violet bar beside each is the championship leader's (violet scored, pale violet lost). Next to the total, the rider's place in the standings and the place they could have had with the points lost, against everyone else's actual points.`}
    >
      {loading && !data ? (
        <SectionSkeleton label="Points lost" height={300} />
      ) : !rider ? (
        <TableFeedbackState type="empty" compact />
      ) : (
        <div className={styles.lostLayout}>
          <div className={styles.lostDetail}>
            <div className={styles.lostHeader}>
              <div className={styles.lostWho}>
                <Rider riderId={rider.riderId}>{rider.name}</Rider>
                <span className={styles.lostMeta}>
                  {[
                    rider.countryCode,
                    `${rider.incidents.length} ${rider.incidents.length === 1 ? "final" : "finals"} with a loss`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
              <div className={styles.lostFigures}>
                {rider.position != null ? (
                  <span
                    className={styles.lostStanding}
                    title={`Standings: P${rider.position} with ${formatPoints(rider.seasonPoints)} pts${rider.potentialPosition != null ? `; P${rider.potentialPosition} with ${formatPoints(rider.seasonPoints + rider.total)} pts without the losses` : ""}`}
                  >
                    {`P${rider.position}`}
                    {rider.potentialPosition != null &&
                    rider.potentialPosition !== rider.position ? (
                      <>
                        <span aria-hidden="true"> → </span>
                        <strong>{`P${rider.potentialPosition}`}</strong>
                      </>
                    ) : null}
                  </span>
                ) : null}
                <span className={styles.lostTotal}>
                  −{formatPoints(rider.total)}
                  <span> pts</span>
                </span>
              </div>
            </div>
            <div ref={chartRef} className={styles.lostChart}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rows}
                  barGap={3}
                  margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                  accessibilityLayer={false}
                >
                  <PlotAreaBlur />
                  <CartesianGrid
                    vertical={false}
                    className={riderStyles.pressureChartGrid}
                  />
                  <XAxis
                    dataKey="label"
                    interval={0}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    tick={{ className: riderStyles.pressureChartTick }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    width={38}
                    tick={{ className: riderStyles.pressureChartTick }}
                  />
                  <Tooltip
                    cursor={{ fill: "rgb(255 255 255 / 4%)" }}
                    isAnimationActive={false}
                    content={({ active, payload, coordinate }) => {
                      const row = payload?.[0]?.payload as LostRow | undefined;
                      if (!active || !row) return null;
                      return (
                        <ChartTooltip
                          active
                          coordinate={coordinate}
                          containerRef={chartRef}
                          label={row.tooltip.label}
                          content={<TooltipRows rows={row.tooltip.rows} />}
                        />
                      );
                    }}
                  />
                  {(
                    [
                      ["scored", "rider", upColor, 0.75],
                      ["lost", "rider", downColor, 0.75],
                      ...(leader
                        ? ([
                            ["leaderScored", "leader", leaderScoredColor, 0.75],
                            ["leaderLost", "leader", leaderLostColor, 0.75],
                          ] as const)
                        : []),
                    ] as const
                  ).map(([key, stack, color, opacity]) => (
                    <Bar
                      key={key}
                      dataKey={key}
                      stackId={stack}
                      maxBarSize={12}
                      fill={color}
                      fillOpacity={opacity}
                      stroke="none"
                      activeBar={false}
                      {...chartMotion}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className={styles.lostKey} aria-hidden="true">
              <span data-kind="scored">Scored</span>
              <span data-kind="lost">Lost</span>
              {leader ? (
                <span data-kind="leader">Leader: {name(leader.name)}</span>
              ) : null}
            </div>
          </div>
          <ol className={styles.lostList} aria-label="Riders who lost the most">
            {riders.map((item, index) => (
              <li key={item.riderId}>
                <button
                  type="button"
                  aria-pressed={item.riderId === rider.riderId}
                  onClick={() => setSelected(item.riderId)}
                  style={
                    {
                      "--share": `${max > 0 ? (item.total / max) * 100 : 0}%`,
                    } as CSSProperties
                  }
                >
                  <span className={styles.countryRank}>{index + 1}</span>
                  <span className={styles.countryName}>{name(item.name)}</span>
                  <span className={styles.countryValue}>
                    −{formatPoints(item.total)}
                  </span>
                  <span className={styles.lostBar} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Section>
  );
}

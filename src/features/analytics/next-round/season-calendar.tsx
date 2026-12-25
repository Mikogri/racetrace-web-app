import type { CSSProperties, ReactNode } from "react";
import { DetailLink } from "../../../components/navigation/detail-navigation";
import { routes } from "../../../config/routes";
import { formatCompetitionClassAbbreviation } from "../../../utils/competition-classes";
import { formatCountryName } from "../../../utils/countries";
import type { SeasonRound } from "../api/get-next-round-data";
import v from "./next-round-variants.module.css";

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

/** "28 May", with the month as the column heads spell it. */
const formatDay = (time: number) =>
  `${new Date(time).getUTCDate()} ${monthFormatter.format(time)}`;

const utcDay = (value: string | null) =>
  value ? Date.parse(`${value.slice(0, 10)}T00:00:00Z`) : Number.NaN;

/** 00:00 UTC of the Monday of the week holding `time`. */
const mondayOf = (time: number) =>
  time - ((new Date(time).getUTCDay() + 6) % 7) * DAY_MS;

type Round = {
  item: SeasonRound;
  start: number;
  end: number;
  status: "next" | "completed" | "upcoming";
};

const venueOf = (item: SeasonRound) => item.venueName ?? item.trackName ?? "--";

function roundTitle(item: SeasonRound) {
  return [
    item.venueName ?? item.trackName,
    formatCountryName(item.countryCode),
    formatCompetitionClassAbbreviation({
      code: item.competitionClassCode,
      name: item.competitionClassName,
    }),
  ]
    .filter(Boolean)
    .join(" / ");
}

/** "28-29", or across a month end "30 Jun-2 Jul". */
function dayRange(start: number, end: number) {
  const from = new Date(start);
  const to = new Date(end);
  if (end === start) return String(from.getUTCDate());
  return from.getUTCMonth() === to.getUTCMonth()
    ? `${from.getUTCDate()}-${to.getUTCDate()}`
    : `${formatDay(start)}-${formatDay(end)}`;
}

function RoundLink({
  round,
  className,
  children,
}: {
  round: Round;
  className?: string;
  children: ReactNode;
}) {
  return (
    <DetailLink
      className={className}
      to={routes.round(round.item.roundId)}
      aria-current={round.status === "next" ? "true" : undefined}
      title={roundTitle(round.item)}
    >
      {children}
    </DetailLink>
  );
}

/**
 * Every week of the season's months, from the first weekend of the first round's month to the
 * last weekend of the last round's month (a week belongs to the month its Saturday falls in),
 * Monday first, each with the rounds starting in it.
 */
function seasonWeeks(rounds: readonly Round[]) {
  const firstStart = new Date(Math.min(...rounds.map((round) => round.start)));
  const lastStart = new Date(Math.max(...rounds.map((round) => round.start)));
  const monthStart = Date.UTC(
    firstStart.getUTCFullYear(),
    firstStart.getUTCMonth(),
    1,
  );
  const monthEnd = Date.UTC(
    lastStart.getUTCFullYear(),
    lastStart.getUTCMonth() + 1,
    0,
  );
  let first = mondayOf(monthStart);
  if (first + 5 * DAY_MS < monthStart) first += WEEK_MS;
  let last = mondayOf(monthEnd);
  if (last + 5 * DAY_MS > monthEnd) last -= WEEK_MS;
  const weeks: Array<{ monday: number; rounds: Round[] }> = [];
  for (let monday = first; monday <= last; monday += WEEK_MS)
    weeks.push({
      monday,
      rounds: rounds.filter((round) => mondayOf(round.start) === monday),
    });
  return weeks;
}

/**
 * The season calendar: a column per month with a tile for every week whose Saturday falls in it;
 * `rounds` are in date order.
 */
export function SeasonCalendar({
  rounds: source,
  nextRoundId,
}: {
  rounds: readonly SeasonRound[];
  nextRoundId: string;
}) {
  const rounds: Round[] = source
    .filter((item) => !Number.isNaN(utcDay(item.startDate)))
    .map((item) => {
      const start = utcDay(item.startDate);
      const end = utcDay(item.endDate);
      return {
        item,
        start,
        end: Number.isNaN(end) || end < start ? start : end,
        status:
          item.roundId === nextRoundId
            ? "next"
            : item.status === "completed"
              ? "completed"
              : "upcoming",
      };
    });
  const weeks = seasonWeeks(rounds);

  // A column per month, a tile for every week whose Saturday falls in it; the weeks without a
  // round are empty tiles carrying only their weekend's date.
  const columns = new Map<string, { month: number; weeks: typeof weeks }>();
  for (const week of weeks) {
    const saturday = new Date(week.monday + 5 * DAY_MS);
    const key = `${saturday.getUTCFullYear()}-${saturday.getUTCMonth()}`;
    const column = columns.get(key) ?? {
      month: Date.UTC(saturday.getUTCFullYear(), saturday.getUTCMonth(), 1),
      weeks: [],
    };
    column.weeks.push(week);
    columns.set(key, column);
  }
  return (
    <ol
      className={v.monthColumns}
      style={{ "--months": columns.size } as CSSProperties}
    >
      {[...columns.values()].map((column) => (
        <li key={column.month}>
          <span className={v.monthName}>
            {monthFormatter.format(column.month)}
          </span>
          {column.weeks.map((week) =>
            week.rounds.length ? (
              week.rounds.map((round) => (
                <RoundLink
                  key={round.item.roundId}
                  round={round}
                  className={v.chip}
                >
                  <strong>{dayRange(round.start, round.end)}</strong>
                  <span>{venueOf(round.item)}</span>
                  <small>{formatCountryName(round.item.countryCode)}</small>
                </RoundLink>
              ))
            ) : (
              <span
                key={week.monday}
                className={v.emptyChip}
                title="No round this weekend"
              >
                {new Date(week.monday + 5 * DAY_MS).getUTCDate()}
              </span>
            ),
          )}
        </li>
      ))}
    </ol>
  );
}

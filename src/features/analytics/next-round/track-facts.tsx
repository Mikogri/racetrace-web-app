import type { ReactNode } from "react";
import { countryFlagCode, formatCountryName } from "../../../utils/countries";
import { formatOneDecimal } from "../../../utils/formatters";
import v from "./next-round-variants.module.css";
import type { UpcomingRound } from "./next-round-sections";

/** One recorded edition here: its winner, the winning time, the gap to second and conditions. */
export type TrackWinner = {
  season: number;
  name: string | null;
  time: number | null;
  margin: number | null;
  condition: string | null;
  finishers: number | null;
  /** The top three of the final, in finishing order; the winner's gap is 0. */
  podium: ReadonlyArray<{
    position: number | null;
    name: string | null;
    team: string | null;
    country: string | null;
    gap: number | null;
  }>;
};

const formatStatus = (status: string) =>
  status
    ? status.charAt(0).toUpperCase() + status.slice(1).replaceAll("_", " ")
    : "--";

/**
 * The track panel: a label and value a row (track, venue, country with its flag, class, length,
 * average slope and the round's status).
 */
export function TrackFacts({ round }: { round: UpcomingRound }) {
  const length = round.trackLengthMeters
    ? Math.round(round.trackLengthMeters)
    : null;
  const slope = round.averageSlope;
  const flag = countryFlagCode(round.countryCode);
  const rows: Array<[string, ReactNode]> = [
    ["Track", round.trackName ?? "--"],
    ["Venue", round.venueName ?? "--"],
    [
      "Country",
      <span className={v.factCountry}>
        {flag ? (
          <img
            src={`https://flagcdn.com/w40/${flag}.png`}
            srcSet={`https://flagcdn.com/w80/${flag}.png 2x`}
            alt=""
            width="20"
            height="15"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        ) : null}
        {formatCountryName(round.countryCode) || "--"}
      </span>,
    ],
    ["Class", round.competitionClassName ?? "--"],
    ["Length", length ? `${length.toLocaleString("en-US")} m` : "--"],
    ["Average slope", slope == null ? "--" : `${formatOneDecimal(slope)}%`],
    ["Status", formatStatus(round.status)],
  ];
  return (
    <dl className={v.factRows}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd
            data-numeric={
              label === "Length" || label === "Average slope" || undefined
            }
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

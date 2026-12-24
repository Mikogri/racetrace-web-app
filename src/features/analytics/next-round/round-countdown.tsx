import type { countdownParts } from "../api/get-next-round-data";
import v from "./next-round-variants.module.css";

const WEEK_MS = 7 * 86_400_000;
/** The wait shown when the end of the last round is unknown: half a year. */
const DEFAULT_WAIT_WEEKS = 26;

const pad = (value: number) => String(value).padStart(2, "0");

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

type Parts = ReturnType<typeof countdownParts>;

/**
 * The countdown card's content: the days to go and a ticking clock over a strip of the wait's
 * weeks, the passed ones low and dim, the race week tall in the brand colour. `since` is when the
 * wait began (the end of the last completed round), NaN when unknown; `target` is 00:00 UTC of
 * the round's first day.
 */
export function RoundCountdown({
  parts,
  now,
  since,
  target,
  venue,
}: {
  parts: Parts;
  now: number;
  since: number;
  target: number;
  venue: string;
}) {
  const known = !Number.isNaN(since) && since < target;
  const start = known ? since : target - DEFAULT_WAIT_WEEKS * WEEK_MS;
  const totalWeeks = Math.min(
    52,
    Math.max(1, Math.ceil((target - start) / WEEK_MS)),
  );
  const passedWeeks = Math.min(
    totalWeeks,
    Math.max(0, Math.floor((now - start) / WEEK_MS)),
  );
  return (
    <>
      <span className={v.stripLabel}>Starts in</span>
      <div
        className={v.weekStrip}
        role="timer"
        aria-label={`${parts.days} days to the start`}
      >
        <span className={v.stripHead}>
          <strong>{parts.days}</strong>
          <span>{parts.days === 1 ? "day" : "days"} to go</span>
          <span className={v.mutedMono}>
            {pad(parts.hours)}:{pad(parts.minutes)}:{pad(parts.seconds)}
          </span>
        </span>
        <span className={v.strip} aria-hidden="true">
          {Array.from({ length: totalWeeks }, (_, index) => (
            <i
              key={index}
              data-state={
                index === totalWeeks - 1
                  ? "race"
                  : index < passedWeeks
                    ? "passed"
                    : undefined
              }
            />
          ))}
        </span>
        <span className={v.stripLegend}>
          <span>{known ? `Since ${shortDate.format(start)}` : ""}</span>
          <span>
            Week {Math.min(totalWeeks, passedWeeks + 1)} of {totalWeeks}
          </span>
          <span>{venue}</span>
        </span>
      </div>
    </>
  );
}

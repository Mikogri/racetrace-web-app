import { useMemo, useState } from "react";
import { SegmentedControl } from "../../../components/navigation/segmented-control";
import { Figure, Key, Readouts } from "../figure/figure";
import { settledStart, usePlayback } from "../figure/use-playback";
import { ordinal } from "./rules";
import {
  clock,
  courseProgress,
  runEnd,
  signed,
  splitPlaces,
  timingPoints,
  timingRows,
  type RunKind,
} from "./timing";
import styles from "./world-cup.module.css";

const kinds: Array<{ value: RunKind; label: string }> = [
  { value: "strong", label: "Strong finish" },
  { value: "fade", label: "Fast start" },
  { value: "dnf", label: "No finish" },
];

/** A track down a hillside, turning less as it gets near the finish. */
function coursePoint(place: number): readonly [number, number] {
  const sway = Math.sin(place * Math.PI * 7) * (1 - place * 0.55);
  return [30 + place * 920 + sway * 14, 28 + place * 182 + sway * 26];
}

function coursePath(from: number, to: number) {
  const steps = Math.max(2, Math.ceil((to - from) * 160));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const [x, y] = coursePoint(from + ((to - from) * index) / steps);
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join("");
}

const sectors = splitPlaces.map((to, index) =>
  coursePath(index === 0 ? 0 : splitPlaces[index - 1]!, to),
);
const wholeCourse = coursePath(0, 1);

const pace = (gap: number) => (gap < 0 ? "faster" : "slower");

export function RaceTiming() {
  const [kind, setKind] = useState<RunKind>("strong");
  const playback = usePlayback({ seconds: 18, initial: settledStart(0.95) });
  const rows = useMemo(() => timingRows(kind), [kind]);
  const end = runEnd(kind);
  // The last part of the clock leaves the finished run on the screen.
  const seconds = Math.min(playback.value / 0.8, 1) * end;
  const stopped = kind === "dnf" && seconds >= end;
  const passed = rows.filter(({ time }) => time <= seconds + 1e-6).length;
  const latest = rows[passed - 1];
  const place = courseProgress(kind, seconds);
  const [x, y] = coursePoint(place);
  return (
    <Figure
      title="Reading a run, split by split"
      badge="SIMULATED"
      action={
        <SegmentedControl
          label="Run"
          options={kinds}
          value={kind}
          onChange={setKind}
        />
      }
      slider="Progress"
      playback={playback}
      valueText={clock(seconds, 1)}
      legend={
        <>
          <Key mark="faster">Sector faster than the leader</Key>
          <Key mark="slower">Sector slower than the leader</Key>
        </>
      }
      caption="Invented times, not a real race. Eight riders are already down. The gap compares the run with the current leader at the same split. The position counts everyone who has passed it."
    >
      <svg
        viewBox="0 0 1000 250"
        role="img"
        aria-label={`Course with four splits. The rider is ${Math.round(place * 100)}% of the way down.`}
        className={styles.course}
      >
        <path d={wholeCourse} className={styles.track} />
        {rows.slice(0, passed).map(({ sectorGap }, index) => (
          <path
            key={index}
            d={sectors[index]}
            className={styles.sector}
            data-pace={pace(sectorGap)}
          />
        ))}
        {passed < timingPoints.length ? (
          <path
            d={coursePath(passed === 0 ? 0 : splitPlaces[passed - 1]!, place)}
            className={styles.sector}
          />
        ) : null}
        {splitPlaces.map((split, index) => {
          const [gateX, gateY] = coursePoint(split);
          return (
            <g key={split} transform={`translate(${gateX} ${gateY})`}>
              <path d="M0 -18V18" className={styles.gate} />
              <text
                y={-28}
                textAnchor={index === 4 ? "end" : "middle"}
                x={index === 4 ? 12 : 0}
                className={styles.gateLabel}
              >
                {index === 4 ? "Finish" : index + 1}
              </text>
            </g>
          );
        })}
        <circle
          cx={x}
          cy={y}
          r={11}
          className={styles.runner}
          data-stopped={stopped}
        />
      </svg>
      <Readouts
        items={[
          { label: "Time", value: stopped ? "DNF" : clock(seconds, 1) },
          { label: "Gap to leader", value: latest ? signed(latest.gap) : "–" },
          {
            label: passed === 5 ? "Final position" : "Position at last split",
            value: latest ? ordinal(latest.position) : "–",
          },
        ]}
      />
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Point</th>
            <th scope="col">Time</th>
            <th scope="col">Gap</th>
            <th scope="col">Position</th>
            <th scope="col">Sector</th>
          </tr>
        </thead>
        <tbody>
          {timingPoints.map((point, index) => {
            const row = index < passed ? rows[index] : undefined;
            const missed = stopped && !row;
            return (
              <tr key={point} data-pending={!row}>
                <th scope="row">{point}</th>
                <td>
                  {row ? clock(row.time) : missed && index === 4 ? "DNF" : "–"}
                </td>
                <td data-pace={row ? pace(row.gap) : undefined}>
                  {row ? signed(row.gap) : "–"}
                </td>
                <td>{row ? row.position : "–"}</td>
                <td data-pace={row ? pace(row.sectorGap) : undefined}>
                  {row ? clock(row.sector) : "–"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Figure>
  );
}

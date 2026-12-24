import { useState } from "react";
import { SegmentedControl } from "../../../components/navigation/segmented-control";
import { Figure, Key, Setting, Settings } from "../figure/figure";
import { settledStart, usePlayback } from "../figure/use-playback";
import { CategoryControl } from "./qualification-figure";
import {
  eliteRules,
  finalSize,
  ordinal,
  roundPoints,
  type EliteCategory,
} from "./rules";
import { SEASON_ROUNDS, seasonRiders } from "./season";
import styles from "./world-cup.module.css";

const MOST_POINTS = 300;

type RoundKind = "regular" | "last";

const roundKinds: Array<{ value: RoundKind; label: string }> = [
  { value: "regular", label: "Regular round" },
  { value: "last", label: "Last round" },
];

export function PointsCalculator() {
  const [category, setCategory] = useState<EliteCategory>("men");
  const [kind, setKind] = useState<RoundKind>("regular");
  const [q1, setQ1] = useState(3);
  const [final, setFinal] = useState(2);
  const { fromQ1, fromQ2 } = eliteRules[category];
  const places = finalSize(category);
  // One step past the last place stands for no result in the final.
  const finalStep = Math.min(final, places + 1);
  const finalPlace = finalStep > places ? null : finalStep;
  const lowestQ1 = fromQ1 * 2;
  const q1Place = Math.min(q1, lowestQ1);
  const last = kind === "last";
  const points = roundPoints(category, q1Place, finalPlace, last);
  const direct = q1Place <= fromQ1;
  const route = direct
    ? `${ordinal(q1Place)} in Q1 goes straight to the final`
    : finalPlace == null
      ? `${ordinal(q1Place)} in Q1 means Q2, where only the top ${fromQ2} go through`
      : `${ordinal(q1Place)} in Q1 scores nothing, but Q2 opened the way to the final`;
  return (
    <Figure
      title="Points from one round"
      badge="CALCULATED"
      action={<CategoryControl value={category} onChange={setCategory} />}
      caption="World Cup points for the elite categories in 2026. “No result” covers riders who missed the final, did not start or did not finish."
    >
      <div className={styles.kind}>
        <SegmentedControl
          label="Round"
          options={roundKinds}
          value={kind}
          onChange={setKind}
        />
      </div>
      <Settings>
        <Setting
          label="Place in Q1"
          min={1}
          max={lowestQ1}
          value={q1Place}
          valueText={ordinal(q1Place)}
          onChange={setQ1}
        />
        <Setting
          label="Place in final"
          min={1}
          max={places + 1}
          value={finalStep}
          valueText={finalPlace == null ? "No result" : ordinal(finalPlace)}
          onChange={setFinal}
        />
      </Settings>
      <div className={styles.sum}>
        <p className={styles.total}>
          <output>{points.total}</output> points
        </p>
        <div className={styles.bar} aria-hidden="true">
          <span
            style={{ transform: `scaleX(${points.final / MOST_POINTS})` }}
            data-part="final"
          />
          <span
            style={{
              transform: `translateX(${(points.final / MOST_POINTS) * 100}%) scaleX(${points.q1 / MOST_POINTS})`,
            }}
            data-part="q1"
          />
        </div>
        <p className={styles.parts}>
          <span data-part="final">Final {points.final}</span>
          <span data-part="q1">Q1 {points.q1}</span>
        </p>
        <p className={styles.route}>
          {route}.{last ? " In the last round, only the final scores." : ""}
        </p>
      </div>
    </Figure>
  );
}

const CHART = { left: 56, right: 990, top: 14, bottom: 300, most: 1800 };
const chartX = (round: number) =>
  CHART.left + (round / SEASON_ROUNDS) * (CHART.right - CHART.left);
const chartY = (points: number) =>
  CHART.bottom - (points / CHART.most) * (CHART.bottom - CHART.top);

/** The line up to a moment between two rounds, and the point it has reached. */
function line(totals: readonly number[], rounds: number) {
  const whole = Math.floor(rounds);
  const from = totals[whole]!;
  const reached =
    from + ((totals[whole + 1] ?? from) - from) * (rounds - whole);
  const points = totals
    .slice(0, whole + 1)
    .map((total, round) => [chartX(round), chartY(total)] as const);
  const end = [chartX(rounds), chartY(reached)] as const;
  return {
    path: `M${[...points, end].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`,
    end,
  };
}

export function ChampionshipSimulator() {
  const playback = usePlayback({ seconds: 18, initial: settledStart(0.95) });
  // The last part of the clock holds the final standings.
  const rounds = Math.min(playback.value / 0.88, 1) * SEASON_ROUNDS;
  const done = Math.floor(rounds + 1e-6);
  const [a, b] = seasonRiders;
  const gap = a.totals[done]! - b.totals[done]!;
  const leader = gap > 0 ? a : b;
  return (
    <Figure
      title="Three wins against a steady season"
      badge="SIMULATED"
      slider="Season"
      playback={playback}
      valueText={done === 0 ? "Start" : `Rd ${done}`}
      legend={
        <>
          <Key mark="second">Rider A</Key>
          <Key mark="high">Rider B</Key>
        </>
      }
      caption="Two invented riders, scored on the 2026 scale for elite men. The table shows places in the final. The totals include Q1, except in round 9, the last."
    >
      <p className={styles.standing} data-tone={leader.tone}>
        {done === 0
          ? "Both start from zero"
          : `${leader.name} ${done === SEASON_ROUNDS ? "wins the overall" : "leads"} by ${Math.abs(gap)} points`}
      </p>
      <svg
        viewBox="0 0 1000 330"
        role="img"
        aria-label={`Points after round ${done}: Rider A ${a.totals[done]}, Rider B ${b.totals[done]}.`}
        className={styles.chart}
      >
        {[0, 600, 1200, 1800].map((points) => (
          <g key={points}>
            <path
              d={`M${CHART.left} ${chartY(points)}H${CHART.right}`}
              className={styles.grid}
            />
            <text
              x={CHART.left - 10}
              y={chartY(points) + 5}
              textAnchor="end"
              className={styles.tick}
            >
              {points}
            </text>
          </g>
        ))}
        {seasonRiders.map(({ tone, totals }) => {
          const { path, end } = line(totals, rounds);
          return (
            <g key={tone} data-tone={tone} className={styles.series}>
              <path d={path} />
              {totals.slice(1, done + 1).map((total, index) => (
                <circle
                  key={index}
                  cx={chartX(index + 1)}
                  cy={chartY(total)}
                  r={4}
                />
              ))}
              <circle cx={end[0]} cy={end[1]} r={6} />
            </g>
          );
        })}
      </svg>
      <table className={styles.season}>
        <thead>
          <tr>
            <th scope="col">Round</th>
            {a.rounds.map((_, index) => (
              <th key={index} scope="col">
                {index + 1}
              </th>
            ))}
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {seasonRiders.map(({ tone, name, rounds: results, totals }) => (
            <tr key={tone} data-tone={tone}>
              <th scope="row">{name}</th>
              {results.map(({ final }, index) => (
                <td
                  key={index}
                  data-pending={index >= done}
                  data-win={final === 1}
                  data-dnf={final == null}
                >
                  {final ?? "DNF"}
                </td>
              ))}
              <td>{totals[done]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Figure>
  );
}

import { useState } from "react";
import { SegmentedControl } from "../../../components/navigation/segmented-control";
import { Figure, Key, Readouts, Setting, Settings } from "../figure/figure";
import { usePlayback } from "../figure/use-playback";
import {
  airSpring,
  coilForce,
  NEGATIVE_VOLUME,
  POSITIVE_VOLUME,
  RAMP_CLICKS,
  rampStroke,
  restingTravel,
  TRAVEL,
  type Stroke,
} from "./springs";
import styles from "./suspension.module.css";

type Point = { travel: number; force: number };
type Tone = "first" | "second" | "push" | "faint";

const WIDTH = 460;
const HEIGHT = 280;
const LEFT = 44;
const BOTTOM = 246;
const TOP = 12;
const px = (travel: number) => LEFT + (travel / TRAVEL) * (WIDTH - LEFT - 12);

/** A curve of a force that depends on the travel alone. */
const sample = (force: (travel: number) => number): Point[] =>
  Array.from({ length: 81 }, (_, index) => {
    const travel = (index / 80) * TRAVEL;
    return { travel, force: force(travel) };
  });

const newtons = (force: number) =>
  `${(Math.round(force / 10) * 10).toLocaleString("en-US")} N`;
const percent = (travel: number) => `${Math.round((travel / TRAVEL) * 100)}%`;

function ForceChart({
  label,
  curves,
  points = [],
  guide,
  max,
}: {
  label: string;
  curves: ReadonlyArray<{ tone: Tone; points: readonly Point[] }>;
  points?: ReadonlyArray<Point & { tone: Tone }>;
  /** A steady load, drawn as a level line. */
  guide?: number;
  max: number;
}) {
  const py = (force: number) => BOTTOM - (force / max) * (BOTTOM - TOP);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
      className={styles.chart}
    >
      {Array.from({ length: Math.floor(max / 1000) + 1 }, (_, index) => (
        <g key={index}>
          <path
            d={`M${LEFT} ${py(index * 1000)}H${WIDTH - 12}`}
            className={styles.grid}
          />
          <text
            x={LEFT - 8}
            y={py(index * 1000) + 4}
            textAnchor="end"
            className={styles.tick}
          >
            {index === 0 ? "0" : `${index} kN`}
          </text>
        </g>
      ))}
      {[0, 50, 100].map((share) => (
        <text
          key={share}
          x={px((share / 100) * TRAVEL)}
          y={BOTTOM + 20}
          textAnchor={share === 0 ? "start" : share === 100 ? "end" : "middle"}
          className={styles.tick}
        >
          {share === 50 ? "50% of travel" : `${share}%`}
        </text>
      ))}
      {guide == null ? null : (
        <path
          d={`M${LEFT} ${py(guide)}H${WIDTH - 12}`}
          className={styles.guide}
        />
      )}
      {curves.map((curve, index) => (
        <path
          key={index}
          d={`M${curve.points
            .map(
              ({ travel, force }) =>
                `${px(travel).toFixed(1)} ${py(force).toFixed(1)}`,
            )
            .join("L")}`}
          className={styles.curve}
          data-tone={curve.tone}
        />
      ))}
      {points.map((point, index) => (
        <circle
          key={index}
          cx={px(point.travel)}
          cy={py(point.force)}
          r={5}
          className={styles.point}
          data-tone={point.tone}
        />
      ))}
    </svg>
  );
}

const RIDER_LOAD = 400;

export function SpringCurves() {
  const [spring, setSpring] = useState<"air" | "coil">("air");
  const [psi, setPsi] = useState(85);
  const [tokens, setTokens] = useState(2);
  const [rate, setRate] = useState(8);
  const forces = {
    air: (travel: number) => airSpring(travel, { psi, tokens }).force,
    coil: (travel: number) => coilForce(travel, rate),
  };
  const force = forces[spring];
  const rest = restingTravel(force, RIDER_LOAD);
  const tones = { air: "first", coil: "second" } as const;
  const other = spring === "air" ? "coil" : "air";
  return (
    <Figure
      title="Air vs coil: force through the travel"
      action={
        <SegmentedControl
          label="Spring"
          options={[
            { value: "air", label: "Air" },
            { value: "coil", label: "Coil" },
          ]}
          value={spring}
          onChange={setSpring}
        />
      }
      legend={
        <>
          <Key mark={spring === "air" ? "low" : "high"}>
            {spring === "air" ? "Air spring" : "Coil spring"}
          </Key>
          <Key mark="rest">
            {spring === "air" ? "Coil, to compare" : "Air, to compare"}
          </Key>
          <Key mark="rest">Level line: a steady {RIDER_LOAD} N load</Key>
        </>
      }
      caption="Illustrative springs with 200 mm of travel at the wheel, not a product's data. Friction and frame leverage are left out."
    >
      <div className={styles.split}>
        <ForceChart
          label={`Force against travel. The air curve bends upwards, the coil is a straight line. ${spring === "air" ? "Air" : "Coil"} is selected.`}
          max={4000}
          guide={RIDER_LOAD}
          curves={[
            { tone: "faint", points: sample(forces[other]) },
            { tone: tones[spring], points: sample(force) },
          ]}
          points={[{ travel: rest, force: RIDER_LOAD, tone: tones[spring] }]}
        />
        <Readouts
          items={[
            { label: "Rests at", value: `${percent(rest)} of travel` },
            { label: "Force at half travel", value: newtons(force(100)) },
            { label: "Force at full travel", value: newtons(force(TRAVEL)) },
          ]}
        />
      </div>
      <Settings>
        {spring === "air" ? (
          <>
            <Setting
              label="Pressure"
              min={60}
              max={110}
              value={psi}
              valueText={`${psi} psi`}
              onChange={setPsi}
            />
            <Setting
              label="Progression"
              min={0}
              max={5}
              value={tokens}
              valueText={`${tokens} ${tokens === 1 ? "token" : "tokens"}`}
              onChange={setTokens}
            />
          </>
        ) : (
          <Setting
            label="Spring rate"
            min={5}
            max={14}
            step={0.5}
            value={rate}
            valueText={`${rate} N/mm`}
            onChange={setRate}
          />
        )}
      </Settings>
    </Figure>
  );
}

/** Drawing scale of the cutaway: units per cm³, so both chambers show their true proportions. */
const PER_VOLUME = 0.8;
const PISTON_HEIGHT = 12;

export function AirChambers() {
  const playback = usePlayback({ seconds: 7, swing: true, initial: 0.35 });
  const [negative, setNegative] = useState<"small" | "large">("large");
  const travel = playback.value * TRAVEL;
  const setup = { psi: 85, negativeVolume: NEGATIVE_VOLUME[negative] };
  const now = airSpring(travel, setup);
  const cap = 12;
  const piston = cap + now.positiveVolume * PER_VOLUME;
  const seal = piston + PISTON_HEIGHT + now.negativeVolume * PER_VOLUME;
  const bottom =
    cap +
    (POSITIVE_VOLUME + NEGATIVE_VOLUME.large) * PER_VOLUME +
    PISTON_HEIGHT;
  const shade = (psi: number) => Math.min(0.06 + (psi / 330) * 0.5, 0.6);
  const length = (force: number) => (force / 2400) * 120;
  const down = length(now.positiveForce);
  const up = length(now.negativeForce);
  const middle = piston + PISTON_HEIGHT / 2;
  return (
    <Figure
      title="Two chambers, two opposing forces"
      slider="Compression"
      playback={playback}
      valueText={`${Math.round(playback.value * 100)}%`}
      action={
        <SegmentedControl
          label="Negative chamber"
          options={[
            { value: "small", label: "Small negative" },
            { value: "large", label: "Large negative" },
          ]}
          value={negative}
          onChange={setNegative}
        />
      }
      legend={
        <>
          <Key mark="low">Positive chamber, resists compression</Key>
          <Key mark="push">Negative chamber, helps it start</Key>
          <Key mark="high">What is left at the wheel</Key>
        </>
      }
      caption="Simplified self-equalising fork spring, upright as in most forks: 85 psi in both chambers at full extension, volumes drawn to scale. Shaft volume and friction are left out."
    >
      <div className={styles.chambers}>
        <svg
          viewBox={`0 0 220 ${bottom + 34}`}
          role="img"
          aria-label="Cutaway of an air spring: the piston moves up into the positive chamber while the negative chamber below it grows."
          className={styles.cutaway}
        >
          <rect
            x={62}
            y={cap}
            width={84}
            height={piston - cap}
            className={styles.positive}
            opacity={shade(now.positivePsi)}
          />
          <rect
            x={62}
            y={piston + PISTON_HEIGHT}
            width={84}
            height={seal - piston - PISTON_HEIGHT}
            className={styles.negative}
            opacity={shade(now.negativePsi) + 0.12}
          />
          <rect
            x={98}
            y={piston + PISTON_HEIGHT}
            width={12}
            height={bottom + 34 - piston - PISTON_HEIGHT}
            className={styles.shaft}
          />
          <rect
            x={62}
            y={piston}
            width={84}
            height={PISTON_HEIGHT}
            rx={2}
            className={styles.piston}
          />
          <path
            d={`M61 ${seal}V${cap}H147V${seal}H114M94 ${seal}H61`}
            className={styles.tube}
          />
          <text x={52} y={cap + 14} textAnchor="end" className={styles.tick}>
            {Math.round(now.positivePsi)} psi
          </text>
          <text x={52} y={seal - 3} textAnchor="end" className={styles.tick}>
            {Math.round(now.negativePsi)} psi
          </text>
          <path
            d={`M172 ${middle - down}V${middle}M166 ${middle - 7}L172 ${middle}L178 ${middle - 7}`}
            className={styles.arrow}
          />
          <path
            d={`M196 ${middle + up}V${middle}M190 ${middle + 7}L196 ${middle}L202 ${middle + 7}`}
            className={styles.arrow}
            data-tone="push"
          />
        </svg>
        <div className={styles.side}>
          <ForceChart
            label="Force of the positive chamber, of the negative chamber, and the difference between them, against travel."
            max={3000}
            curves={[
              {
                tone: "first",
                points: sample((at) => airSpring(at, setup).positiveForce),
              },
              {
                tone: "push",
                points: sample((at) => airSpring(at, setup).negativeForce),
              },
              {
                tone: "second",
                points: sample((at) => airSpring(at, setup).force),
              },
            ]}
            points={[
              { travel, force: now.positiveForce, tone: "first" },
              { travel, force: now.negativeForce, tone: "push" },
              { travel, force: now.force, tone: "second" },
            ]}
          />
          <Readouts
            items={[
              { label: "At the wheel now", value: newtons(now.force) },
              {
                label: "To move the first 10 mm",
                value: newtons(airSpring(10, setup).force),
              },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

export function EndStroke() {
  const [tokens, setTokens] = useState(3);
  const [clicks, setClicks] = useState(12);
  const [stroke, setStroke] = useState<Stroke>("fast");
  const psi = 85;
  const ramp = rampStroke(psi, clicks, stroke);
  const token = (travel: number) => airSpring(travel, { psi, tokens }).force;
  return (
    <Figure
      title="Tokens vs Ramp Control"
      action={
        <SegmentedControl
          label="Speed of the stroke"
          options={[
            { value: "slow", label: "Slow push" },
            { value: "fast", label: "Hard hit" },
          ]}
          value={stroke}
          onChange={setStroke}
        />
      }
      legend={
        <>
          <Key mark="low">Tokens: less volume, always</Key>
          <Key mark="high">Ramp Control: depends on speed</Key>
          <Key mark="rest">Same fork, no tokens</Key>
        </>
      }
      caption="Compression only, at 85 psi. The valve and chamber sizes are our own assumptions, chosen so the full range matches MRP's claim of up to four spacers on a hard hit. In a real fork a fast stroke also heats the air a little, which is left out."
    >
      <div className={styles.split}>
        <ForceChart
          label="Force against travel for tokens and for Ramp Control. Both start alike and separate near the end of the travel."
          max={4000}
          curves={[
            {
              tone: "faint",
              points: sample((travel) => airSpring(travel, { psi }).force),
            },
            { tone: "first", points: sample(token) },
            { tone: "second", points: ramp },
          ]}
        />
        <Readouts
          items={[
            {
              label: "Full travel, tokens",
              value: newtons(token(TRAVEL)),
            },
            {
              label: "Full travel, Ramp Control",
              value: newtons(ramp.at(-1)?.force ?? 0),
            },
          ]}
        />
      </div>
      <Settings>
        <Setting
          label="Tokens"
          min={0}
          max={5}
          value={tokens}
          valueText={String(tokens)}
          onChange={setTokens}
        />
        <Setting
          label="Ramp Control"
          min={0}
          max={RAMP_CLICKS}
          value={clicks}
          valueText={`${clicks} clicks`}
          onChange={setClicks}
        />
      </Settings>
    </Figure>
  );
}

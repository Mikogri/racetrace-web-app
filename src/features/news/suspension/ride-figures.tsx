import { useMemo, useState } from "react";
import { SegmentedControl } from "../../../components/navigation/segmented-control";
import { Figure, Key, Readouts, Setting, Settings } from "../figure/figure";
import { usePlayback } from "../figure/use-playback";
import {
  contactShare,
  FRONT_ARM,
  raceTrack,
  REAR_ARM,
  REPEATED_HITS,
  repeatedHits,
  ride,
  singleWheel,
  SPACING,
  TRACK_PARTS,
  travelBetween,
  WHEEL_RADIUS,
  wholeBike,
  type Ride,
  type Setup,
  type Terrain,
} from "./ride";
import { TRAVEL } from "./springs";
import styles from "./suspension.module.css";

type Tone = "first" | "second";
const mm = (metres: number) => metres * 1000;
const RADIUS = mm(WHEEL_RADIUS);
/** How much slower than life the figures play. */
const SLOW_MOTION = 2.5;

const percent = (travel: number) => `${Math.round((travel / TRAVEL) * 100)}%`;
const kmh = (speed: number) => `${Math.round(speed * 3.6)} km/h`;
const at = (values: ArrayLike<number>, x: number) =>
  values[Math.min(Math.max(Math.round(x / SPACING), 0), values.length - 1)] ??
  0;

/** Outline of the ground in millimetres, y down, closed far below. */
function groundPath({ ground, length }: Terrain) {
  const points = Array.from(
    ground,
    (height, index) =>
      `${mm(index * SPACING).toFixed(0)} ${(-mm(height)).toFixed(1)}`,
  );
  return `M-4000 0L${points.join("L")}H${mm(length) + 4000}V6000H-4000Z`;
}
const hitsPath = groundPath(repeatedHits);
const trackPath = groundPath(raceTrack);

function Wheel({ x, y, rolled }: { x: number; y: number; rolled: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle r={RADIUS - 22} className={styles.tyre} />
      <circle r={RADIUS - 62} className={styles.rim} />
      <g transform={`rotate(${rolled.toFixed(1)})`}>
        {[0, 45, 90, 135].map((angle) => (
          <path
            key={angle}
            d={`M${62 - RADIUS} 0H${RADIUS - 62}`}
            transform={`rotate(${angle})`}
            className={styles.spoke}
          />
        ))}
      </g>
      <circle r={24} className={styles.hub} />
    </g>
  );
}

const rolledAt = (x: number) => ((x / WHEEL_RADIUS) * 180) / Math.PI;

/** Travel in use along the ground: fully extended at the top, bottomed out at the bottom. */
function TravelTrace({
  result,
  length,
  x,
  tone,
  parts,
  label,
}: {
  result: Ride;
  length: number;
  x: number;
  tone: Tone;
  parts: ReadonlyArray<{ label: string; from: number; to: number }>;
  label: string;
}) {
  const lines = useMemo(
    () =>
      result.wheels.map(
        ({ travel }) =>
          `M${Array.from(
            travel,
            (value, index) =>
              `${(index * SPACING).toFixed(2)} ${value.toFixed(1)}`,
          )
            .filter((_, index) => index % 2 === 0)
            .join("L")}`,
      ),
    [result],
  );
  return (
    <div className={styles.trace}>
      <p className={styles.traceTitle}>
        <span>Travel in use</span>
        <span>top: extended, bottom: bottomed out, dashed: sag</span>
      </p>
      <svg
        viewBox={`0 0 ${length} ${TRAVEL}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={label}
      >
        {parts.map((part) => (
          <rect
            key={part.label}
            x={part.from}
            width={part.to - part.from}
            height={TRAVEL}
            className={styles.part}
          />
        ))}
        <path d={`M0 ${result.sag}H${length}`} className={styles.traceSag} />
        {lines.map((line, index) => (
          <path
            key={index}
            d={line}
            className={styles.traceLine}
            data-tone={tone}
            data-end={lines.length > 1 && index === 0 ? "rear" : undefined}
          />
        ))}
        <path d={`M${x} 0V${TRAVEL}`} className={styles.traceNow} />
      </svg>
      <div className={styles.parts} aria-hidden="true">
        {parts.map((part) => (
          <span
            key={part.label}
            style={{ left: `${((part.from + part.to) / 2 / length) * 100}%` }}
          >
            {part.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const rebounds = { fast: 0, balanced: 4, slow: 9 } as const;
type Rebound = keyof typeof rebounds | "custom";
const HITS_FROM = REPEATED_HITS[0]!;
const HITS_TO = REPEATED_HITS.at(-1)!;

export function DampingSimulator() {
  const [compression, setCompression] = useState(3);
  const [rebound, setRebound] = useState<number>(rebounds.slow);
  const [speed, setSpeed] = useState(6);
  const { length } = repeatedHits;
  const playback = usePlayback({
    seconds: (length / speed) * SLOW_MOTION,
    initial: 0.5,
  });
  const result = useMemo(
    () =>
      ride(
        repeatedHits,
        singleWheel,
        { spring: 1, compression, rebound },
        speed,
      ),
    [compression, rebound, speed],
  );
  const x = 1 + playback.value * (length - 1);
  const wheel = result.wheels[0]!;
  const axle = -RADIUS - mm(at(wheel.axle, x));
  const body = -RADIUS - mm(at(result.body, x)) - 640;
  const shaft = at(wheel.shaft, x);
  const preset =
    (Object.keys(rebounds) as Array<keyof typeof rebounds>).find(
      (key) => rebounds[key] === rebound,
    ) ?? "custom";
  return (
    <Figure
      title="Compression, rebound and packing"
      slider="Position"
      playback={playback}
      valueText={`${Math.round(playback.value * 100)}%`}
      action={
        <SegmentedControl<Rebound>
          label="Rebound example"
          options={[
            { value: "fast", label: "Too fast" },
            { value: "balanced", label: "Controlled" },
            { value: "slow", label: "Too slow" },
          ]}
          value={preset}
          onChange={(value) => {
            if (value !== "custom") setRebound(rebounds[value]);
          }}
        />
      }
      caption="Simplified model of one wheel carrying half a bike and rider over seven equal bumps, in slow motion. Damping runs from 0 (open) to 10 (closed) and does not match clicks on a real damper."
    >
      <svg
        viewBox={`${mm(x) - 1500} -1450 3000 1600`}
        role="img"
        aria-label="A sprung wheel rolling over a row of equal bumps with a weight above it."
        className={styles.scene}
      >
        <path d={hitsPath} className={styles.ground} />
        <Wheel x={mm(x)} y={axle} rolled={rolledAt(x)} />
        <path
          d={`M${mm(x)} ${body}V${axle - 200}`}
          className={styles.stanchion}
        />
        <path d={`M${mm(x)} ${axle - 330}V${axle}`} className={styles.leg} />
        <rect
          x={mm(x) - 330}
          y={body - 230}
          width={660}
          height={230}
          rx={24}
          className={styles.mass}
        />
        <text x={mm(x)} y={body - 92} className={styles.massLabel}>
          Bike and rider
        </text>
      </svg>
      <TravelTrace
        result={result}
        length={length}
        x={x}
        tone="first"
        parts={[
          { label: "Seven bumps", from: HITS_FROM - 0.3, to: HITS_TO + 0.3 },
        ]}
        label={`Travel in use over the bumps. Average ${percent(travelBetween(result, HITS_FROM, HITS_TO).mean)}, at rest ${percent(result.sag)}.`}
      />
      <Readouts
        items={[
          { label: "Travel used at rest", value: percent(result.sag) },
          {
            label: "Average in the bumps",
            value: percent(travelBetween(result, HITS_FROM, HITS_TO).mean),
          },
          {
            label: "Tyre on the ground",
            value: `${Math.round(contactShare(result) * 100)}%`,
          },
          {
            label: "Shaft speed now",
            value: `${Math.abs(shaft).toFixed(1)} m/s ${shaft >= 0 ? "in" : "out"}`,
          },
        ]}
      />
      <Settings>
        <Setting
          label="Compression"
          min={0}
          max={10}
          value={compression}
          valueText={String(compression)}
          onChange={setCompression}
        />
        <Setting
          label="Rebound"
          min={0}
          max={10}
          value={rebound}
          valueText={String(rebound)}
          onChange={setRebound}
        />
        <Setting
          label="Riding speed"
          min={4}
          max={10}
          step={0.5}
          value={speed}
          valueText={kmh(speed)}
          onChange={setSpeed}
        />
      </Settings>
    </Figure>
  );
}

/** Level of the ground averaged around a place, for a camera that follows the slope. */
function levelAt(x: number) {
  let total = 0;
  for (let offset = -1.5; offset <= 1.5; offset += 0.1)
    total += at(raceTrack.ground, x + offset);
  return total / 31;
}

function Bike({
  result,
  x,
  tone,
  name,
}: {
  result: Ride;
  x: number;
  tone: Tone;
  name: string;
}) {
  const body = at(result.body, x);
  const pitch = at(result.pitch, x);
  // Points of the frame are given from the centre of mass at axle height, suspension extended.
  const place = (px: number, py: number) => {
    const turn = Math.atan(pitch);
    return {
      x: mm(x) + px * Math.cos(turn) - py * Math.sin(turn),
      y: -(RADIUS + mm(body) + px * Math.sin(turn) + py * Math.cos(turn)),
    };
  };
  const [rear, front] = [-REAR_ARM, FRONT_ARM].map((arm, index) => ({
    x: mm(x + arm),
    y: -RADIUS - mm(at(result.wheels[index]!.axle, x)),
  })) as [{ x: number; y: number }, { x: number; y: number }];
  const path = (...points: Array<{ x: number; y: number }>) =>
    `M${points.map((point) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join("L")}`;
  const between = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    share: number,
  ) => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share });
  const pivot = place(-70, 70);
  const crown = place(425, 560);
  // The lower legs keep their length; the bright part of the fork is the travel left.
  const legTop = (() => {
    const span = Math.hypot(crown.x - front.x, crown.y - front.y);
    return between(front, crown, Math.min(330 / span, 1));
  })();
  const link = between(pivot, rear, 0.3);
  const rocker = { x: link.x + 40, y: link.y - 170 };
  const mount = place(175, 330);
  return (
    <svg
      viewBox={`${mm(x) - 1250} ${-mm(levelAt(x)) - 1330} 2500 1640`}
      role="img"
      aria-label={`${name} on the track.`}
      className={styles.scene}
    >
      <path d={trackPath} className={styles.ground} />
      <Wheel x={rear.x} y={rear.y} rolled={rolledAt(x)} />
      <Wheel x={front.x} y={front.y} rolled={rolledAt(x)} />
      <path
        d={path(rocker, mount)}
        className={styles.stanchion}
        data-tone={tone}
      />
      <path d={path(pivot, rear, rocker, pivot)} className={styles.arm} />
      <path d={path(front, legTop)} className={styles.leg} />
      <path
        d={path(legTop, crown)}
        className={styles.stanchion}
        data-tone={tone}
      />
      <path
        d={`${path(place(-70, 10), place(-170, 440), place(385, 640), crown, place(-70, 10))}M${path(place(-170, 440), place(-215, 590)).slice(1)}`}
        className={styles.frame}
      />
      <path
        d={path(place(-320, 600), place(-100, 590))}
        className={styles.frame}
      />
      <path
        d={path(place(385, 640), place(370, 730), place(290, 760))}
        className={styles.frame}
      />
    </svg>
  );
}

const riders = { recreational: 5, racer: 11 } as const;
type Rider = keyof typeof riders | "custom";
const TRACK_FROM = 1.2;
const TRACK_TO = raceTrack.length - 1.6;

function SetupPanel({
  name,
  tone,
  setup,
  onChange,
  speed,
  x,
}: {
  name: string;
  tone: Tone;
  setup: Setup;
  onChange: (setup: Setup) => void;
  speed: number;
  x: number;
}) {
  const result = useMemo(
    () => ride(raceTrack, wholeBike, setup, speed),
    [setup, speed],
  );
  const whole = travelBetween(result, TRACK_FROM, TRACK_TO);
  const [roots, dip] = TRACK_PARTS;
  return (
    <div className={styles.bike}>
      <p className={styles.bikeTitle} data-tone={tone}>
        {name}
      </p>
      <Bike result={result} x={x} tone={tone} name={name} />
      <TravelTrace
        result={result}
        length={raceTrack.length}
        x={x}
        tone={tone}
        parts={TRACK_PARTS}
        label={`${name}: travel in use along the track, up to ${percent(whole.deepest)}.`}
      />
      <Readouts
        items={[
          { label: "Sag", value: percent(result.sag) },
          {
            label: "Average in the roots",
            value: percent(travelBetween(result, roots.from, roots.to).mean),
          },
          {
            label: "Deepest in the dip",
            value: percent(travelBetween(result, dip.from, dip.to).deepest),
          },
          { label: "Most travel used", value: percent(whole.deepest) },
          { label: "Bottom-outs", value: String(result.bottomOuts) },
        ]}
      />
      <div>
        <Setting
          label="Spring"
          min={70}
          max={150}
          step={5}
          value={Math.round(setup.spring * 100)}
          valueText={`${Math.round(setup.spring * 100)}%`}
          onChange={(value) => onChange({ ...setup, spring: value / 100 })}
        />
        <Setting
          label="Compression"
          min={0}
          max={10}
          value={setup.compression}
          valueText={String(setup.compression)}
          onChange={(compression) => onChange({ ...setup, compression })}
        />
        <Setting
          label="Rebound"
          min={0}
          max={10}
          value={setup.rebound}
          valueText={String(setup.rebound)}
          onChange={(rebound) => onChange({ ...setup, rebound })}
        />
      </div>
    </div>
  );
}

export function SetupUnderLoad() {
  const [speed, setSpeed] = useState<number>(riders.recreational);
  const [softer, setSofter] = useState<Setup>({
    spring: 0.8,
    compression: 2,
    rebound: 4,
  });
  const [firmer, setFirmer] = useState<Setup>({
    spring: 1.35,
    compression: 6,
    rebound: 4,
  });
  const playback = usePlayback({
    seconds: (raceTrack.length / speed) * SLOW_MOTION,
    initial: 0.55,
  });
  const x = TRACK_FROM + playback.value * (TRACK_TO - TRACK_FROM);
  const rider =
    (Object.keys(riders) as Array<keyof typeof riders>).find(
      (key) => riders[key] === speed,
    ) ?? "custom";
  return (
    <Figure
      title="One bike, two setups, two riders"
      slider="Position"
      playback={playback}
      valueText={`${Math.round(playback.value * 100)}%`}
      action={
        <SegmentedControl<Rider>
          label="Ridden by"
          options={[
            { value: "recreational", label: "Recreational rider" },
            { value: "racer", label: "World Cup racer" },
          ]}
          value={rider}
          onChange={(value) => {
            if (value !== "custom") setSpeed(riders[value]);
          }}
        />
      }
      legend={
        <>
          <Key mark="low">Fork, softer bike</Key>
          <Key mark="high">Fork, firmer bike</Key>
          <Key mark="rest">Fainter line: rear wheel</Key>
        </>
      }
      caption="A simplified demonstration of mechanics, not World Cup data. Both bikes are identical and ride the same ground at the same speed; the rider is a fixed weight that does not absorb anything. Speeds and settings are examples. Spring 100% is this model's reference; damping runs from 0 (open) to 10 (closed)."
    >
      <Settings>
        <Setting
          label="Riding speed"
          min={5}
          max={12}
          step={0.5}
          value={speed}
          valueText={kmh(speed)}
          onChange={setSpeed}
        />
      </Settings>
      <div className={styles.bikes}>
        <SetupPanel
          name="Softer setup"
          tone="first"
          setup={softer}
          onChange={setSofter}
          speed={speed}
          x={x}
        />
        <SetupPanel
          name="Firmer setup"
          tone="second"
          setup={firmer}
          onChange={setFirmer}
          speed={speed}
          x={x}
        />
      </div>
    </Figure>
  );
}

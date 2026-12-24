import { useState } from "react";
import { Figure, Key, Setting, Settings } from "../figure/figure";
import { usePlayback } from "../figure/use-playback";
import { examples, whole, type Tone } from "./examples";
import { Bar, Panel, Panels } from "./parts";
import { corner, GRAVITY, HEAVIER, metresPerSecond } from "./physics";
import styles from "./mass.module.css";

const SLOW_MOTION = 2;
/** Straight before and after the corner, as a share of its radius. */
const STRAIGHT = 0.55;
/** The drawing's scale: a radius is always this long, the trail gets narrower as it grows. */
const DRAWN = 100;

type Pose = { x: number; y: number; heading: number; turning: boolean };

/**
 * Where the bike is, in drawn units with the corner's centre at 0,0 and y down. It comes up on the
 * right and leaves to the left; `ridden` is wider than the corner once the tyres slide.
 */
function pose(progress: number, ridden: number): Pose {
  const arc = (Math.PI / 2) * DRAWN;
  const straight = STRAIGHT * DRAWN;
  const along = progress * (arc + 2 * straight);
  if (along < straight)
    return { x: DRAWN, y: straight - along, heading: 0, turning: false };
  const sliding = ridden > DRAWN;
  const turned = Math.min(along - straight, sliding ? Infinity : arc);
  const angle = turned / ridden;
  const x = DRAWN - ridden + ridden * Math.cos(angle);
  const y = -ridden * Math.sin(angle);
  if (sliding || along - straight < arc)
    return { x, y, heading: angle, turning: true };
  return {
    x: x - (along - straight - arc),
    y,
    heading: Math.PI / 2,
    turning: false,
  };
}

function TopView({
  tone,
  name,
  progress,
  radius,
  result,
  scale,
}: {
  tone: Tone;
  name: string;
  progress: number;
  radius: number;
  result: ReturnType<typeof corner>;
  /** Drawn units per newton. */
  scale: number;
}) {
  const metre = DRAWN / radius;
  const ridden = (result.ridden / radius) * DRAWN;
  const { x, y, heading, turning } = pose(progress, ridden);
  const degrees = (-heading * 180) / Math.PI;
  const path = `M${DRAWN} ${DRAWN}V0A${DRAWN} ${DRAWN} 0 0 0 0 ${-DRAWN}H${-DRAWN}`;
  const given = Math.min(result.needed, result.available) * scale;
  const needed = result.needed * scale;
  return (
    <svg
      viewBox="-62 -152 224 212"
      role="img"
      aria-label={`${name} bike in the corner from above. It needs ${whole(result.needed)} N sideways and the tyres can give ${whole(result.available)} N.`}
      className={styles.scene}
    >
      <path
        d={path}
        className={styles.trailBed}
        strokeWidth={Math.min(Math.max(metre * 1.6, 14), 34)}
      />
      <path d={path} className={styles.idealLine} />
      <circle r={1.6} className={styles.centre} />
      <g
        transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${degrees.toFixed(2)})`}
      >
        {turning ? (
          <>
            {result.holds ? null : (
              <path d={`M${-given} 0H${-needed}`} className={styles.missing} />
            )}
            <path
              d={`M-11 0H${-given}M${7 - given} -5L${-given} 0L${7 - given} 5`}
              className={styles.sideForce}
              data-tone={tone}
            />
          </>
        ) : null}
        <g className={styles.fromAbove} data-tone={tone}>
          <path d="M0 -19V-10M0 9V19" className={styles.topWheel} />
          <path d="M-11 -9.5H11" className={styles.topBars} />
          <path d="M-8 2L-10 -8M8 2L10 -8" className={styles.topArms} />
          <ellipse cy={4} rx={9.5} ry={6} />
          <circle cy={-2.5} r={5} className={styles.topHelmet} />
        </g>
      </g>
    </svg>
  );
}

export function Cornering() {
  const [speed, setSpeed] = useState(20);
  const [radius, setRadius] = useState(5);
  const [grip, setGrip] = useState(0.7);
  const metres = metresPerSecond(speed);
  const length = radius * (Math.PI / 2 + 2 * STRAIGHT);
  const playback = usePlayback({
    seconds: (length / metres) * SLOW_MOTION,
    initial: 0.5,
  });
  const results = examples.map((example) => ({
    ...example,
    result: corner(example.mass, metres, radius, grip),
  }));
  const { holds } = results[0]!.result;
  const largest = Math.max(
    ...results.flatMap(({ result }) => [result.needed, result.available]),
  );
  const limit = Math.sqrt(grip * GRAVITY * radius) * 3.6;
  // Both panels share a scale; the arrows shrink only when they would leave the drawing.
  const scale = 82 / Math.max(largest, HEAVIER * GRAVITY);
  return (
    <Figure
      title="The same corner at the same speed"
      badge="SIMULATED"
      slider="Position"
      playback={playback}
      valueText={`${Math.round(playback.value * 100)}%`}
      legend={
        <>
          <Key mark="ideal">Intended line</Key>
          <Key mark="missing">Force the tyres cannot give</Key>
        </>
      }
      caption="Calculated, not measured, and shown slower than life. A flat corner with one grip value for both tyres, a steady speed and no berm, bumps or load shifts. Solid arrows show the sideways force the tyres give. In this ideal model both systems reach the limit at the same speed; real tyres, ground and riders do not split so evenly."
    >
      <Panels>
        {results.map(({ tone, name, mass, result }) => (
          <Panel key={tone} tone={tone} name={name} mass={mass}>
            <TopView
              tone={tone}
              name={name}
              progress={playback.value}
              radius={radius}
              result={result}
              scale={scale}
            />
            <Bar
              label="Needed"
              value={`${whole(result.needed)} N`}
              share={result.needed / largest}
              tone={tone}
            />
            <Bar
              label="Available grip"
              value={`${whole(result.available)} N`}
              share={result.available / largest}
              tone="limit"
            />
          </Panel>
        ))}
      </Panels>
      <p className={styles.result} data-warning={!holds} role="status">
        {holds
          ? `Within the grip limit. This corner allows ${Math.floor(limit)} km/h, whatever the mass.`
          : `Over the grip limit. Both run wide: this corner allows ${Math.floor(limit)} km/h, whatever the mass.`}
      </p>
      <Settings>
        <Setting
          label="Speed"
          min={10}
          max={40}
          value={speed}
          valueText={`${speed} km/h`}
          onChange={setSpeed}
        />
        <Setting
          label="Radius"
          min={3}
          max={20}
          step={0.5}
          value={radius}
          valueText={`${radius} m`}
          onChange={setRadius}
        />
        <Setting
          label="Grip (μ)"
          min={0.3}
          max={1}
          step={0.05}
          value={grip}
          valueText={grip.toFixed(2)}
          onChange={setGrip}
        />
      </Settings>
    </Figure>
  );
}

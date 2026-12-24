import { useState, type ReactNode } from "react";
import { SegmentedControl } from "../../../components/navigation/segmented-control";
import {
  Arrow,
  AxlePath,
  Chain,
  Chassis,
  Crank,
  Dot,
  PivotMark,
  Scene,
  Wheel,
} from "./drawing";
import {
  axleAt,
  axlePath,
  BUMP_HEIGHT,
  BUMP_LENGTH,
  bumpPass,
  chainGrowth,
  drivetrainAt,
  GROUND,
  pedalKickback,
  rearwardAt,
  SAG,
  TRAVEL,
  type Layout,
} from "./kinematics";
import { Figure, Key } from "../figure/figure";
import shell from "../figure/figure.module.css";
import { usePlayback } from "../figure/use-playback";
import styles from "./high-pivot.module.css";

const layouts = ["low", "high"] as const;
const names: Record<Layout, string> = { low: "Low pivot", high: "High pivot" };

function Panel({
  layout,
  readouts,
  children,
}: {
  layout: Layout;
  readouts: ReadonlyArray<{ label: string; value: string }>;
  children: ReactNode;
}) {
  return (
    <div className={shell.panel}>
      <p className={styles.panelTitle} data-layout={layout}>
        {names[layout]}
      </p>
      {children}
      <dl className={shell.readouts}>
        {readouts.map((readout) => (
          <div key={readout.label}>
            <dt>{readout.label}</dt>
            <dd>{readout.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function axleReadout(layout: Layout, travel: number) {
  const offset = Math.round(rearwardAt(layout, travel));
  if (offset === 0) return "0 mm";
  return `${Math.abs(offset)} mm ${offset > 0 ? "back" : "forward"}`;
}

/** Both axle paths from one starting point, enlarged, at one scale in both directions. */
function PathPlot({ travel }: { travel: number }) {
  const start = axleAt("low", 0);
  const local = (layout: Layout, amount: number) => ({
    x: axleAt(layout, amount).x - start.x,
    y: amount,
  });
  return (
    <div className={styles.plot}>
      <p className={styles.panelTitle}>Axle paths, enlarged</p>
      <svg
        viewBox="-62 -216 124 246"
        role="img"
        aria-label="Both axle paths from the same starting point: the high pivot's leans back, the low pivot's curves forward."
      >
        {[0, 50, 100, 150, 200].map((level) => (
          <g key={level}>
            <path d={`M-40 ${-level}H40`} className={styles.grid} />
            <text x={60} y={-level + 3} className={styles.tick}>
              {level}
            </text>
          </g>
        ))}
        <path d="M0 0V-200" className={styles.vertical} />
        {layouts.map((layout) => (
          <g key={layout}>
            <path
              d={`M${axlePath(layout)
                .map(
                  (point) =>
                    `${(point.x - start.x).toFixed(2)} ${(start.y - point.y).toFixed(2)}`,
                )
                .join("L")}`}
              className={styles.plotPath}
              data-layout={layout}
            />
            <circle
              cx={local(layout, travel).x}
              cy={-local(layout, travel).y}
              r={4}
              className={styles.dot}
              data-layout={layout}
            />
          </g>
        ))}
        <text x={-60} y={22} className={styles.direction}>
          ← back
        </text>
        <text x={60} y={22} className={styles.tick}>
          forward →
        </text>
      </svg>
    </div>
  );
}

export function PivotComparison() {
  const playback = usePlayback({ seconds: 7, swing: true, initial: 0.6 });
  const travel = playback.value * TRAVEL;
  return (
    <Figure
      title="Low pivot vs high pivot"
      slider="Compression"
      playback={playback}
      valueText={`${Math.round(playback.value * 100)}%`}
      legend={
        <>
          <Key mark="pivot">Main pivot</Key>
          <Key mark="low">Axle path, low pivot</Key>
          <Key mark="high">Axle path, high pivot</Key>
        </>
      }
      caption="Simplified single-pivot bikes with the same wheel, 200 mm of travel and the same starting point. Only the pivot height differs. Millimetres describe this model, not a particular bike."
    >
      <div className={styles.withPlot}>
        {layouts.map((layout) => (
          <Panel
            key={layout}
            layout={layout}
            readouts={[
              { label: "Axle vs start", value: axleReadout(layout, travel) },
            ]}
          >
            <Scene
              box={[-860, 520, 1290, 880]}
              label={`${names[layout]} bike with its rear axle path.`}
            >
              <Wheel centre={axleAt(layout, travel)} />
              <Chassis layout={layout} travel={travel} />
              <AxlePath layout={layout} />
              <PivotMark layout={layout} />
              <Dot centre={axleAt(layout, travel)} layout={layout} />
            </Scene>
          </Panel>
        ))}
        <PathPlot travel={travel} />
      </div>
    </Figure>
  );
}

export function IdlerExplained() {
  const playback = usePlayback({ seconds: 7, swing: true, initial: 0.6 });
  const [idler, setIdler] = useState<"on" | "off">("on");
  const travel = playback.value * TRAVEL;
  return (
    <Figure
      title="What the idler does to the chain"
      slider="Compression"
      playback={playback}
      valueText={`${Math.round(playback.value * 100)}%`}
      action={
        <SegmentedControl
          label="High pivot drivetrain"
          options={[
            { value: "on", label: "With idler" },
            { value: "off", label: "Without" },
          ]}
          value={idler}
          onChange={setIdler}
        />
      }
      legend={
        <>
          <Key mark="low">Upper run, low pivot</Key>
          <Key mark="high">Upper run, high pivot</Key>
          <Key mark="rest">Crank before the hit</Key>
        </>
      }
      caption="The cassette is held still, which is the worst case for kickback. The idler in this model sits exactly on the pivot and matches the cog, so it cancels growth completely. Production bikes often offset it on purpose and keep some."
    >
      <div className={shell.panels}>
        {layouts.map((layout) => {
          const routed = layout === "high" && idler === "on";
          const growth = Math.abs(chainGrowth(layout, travel, routed));
          const kickback = pedalKickback(layout, travel, routed);
          return (
            <Panel
              key={layout}
              layout={layout}
              readouts={[
                {
                  label: "Upper chain growth",
                  value: `${Math.round(growth)} mm`,
                },
                {
                  label: "Crank pulled back",
                  value: `${Math.round(Math.abs(kickback))}°`,
                },
              ]}
            >
              <Scene
                box={[-600, 285, 800, 470]}
                label={`${names[layout]} drivetrain${routed ? " with the chain over an idler at the main pivot" : ""}.`}
              >
                <path
                  d={`M${axleAt(layout, travel).x} ${-axleAt(layout, travel).y}L${layout === "low" ? "15 -75" : "0 -190"}`}
                  className={styles.armHint}
                />
                <Chain
                  drivetrain={drivetrainAt(layout, travel, routed)}
                  layout={layout}
                />
                <Crank kickback={kickback} layout={layout} />
                {routed ? null : <PivotMark layout={layout} />}
                {routed ? (
                  <Dot centre={{ x: 0, y: 190 }} layout={layout} radius={9} />
                ) : null}
              </Scene>
            </Panel>
          );
        })}
      </div>
    </Figure>
  );
}

export function SquareEdgeImpact() {
  // Starts, and rests under reduced motion, with both wheels climbing the edge.
  const playback = usePlayback({ seconds: 8, initial: 0.33 });
  return (
    <Figure
      title="The same edge, two axle paths"
      slider="Pass over the edge"
      playback={playback}
      valueText={`${Math.round(playback.value * 100)}%`}
      legend={
        <>
          <Key mark="push">Push from the edge</Key>
          <Key mark="low">Axle's way out, low pivot</Key>
          <Key mark="high">Axle's way out, high pivot</Key>
        </>
      }
      caption="Seen from the bike: the frame moves level at a constant speed and the ground passes under it. The model shows directions only. Tyre, damping and rider are left out, so it says nothing about how much speed or grip is gained."
    >
      <div className={shell.panels}>
        {layouts.map((layout) => {
          const pass = bumpPass(layout, playback.value);
          const rest = axleAt(layout, SAG);
          return (
            <Panel
              key={layout}
              layout={layout}
              readouts={[
                {
                  label: "Axle vs start",
                  value: (() => {
                    const offset = Math.round(rest.x - pass.axle.x);
                    if (offset === 0) return "0 mm";
                    return `${Math.abs(offset)} mm ${offset > 0 ? "back" : "forward"}`;
                  })(),
                },
                {
                  label: "Push vs axle path",
                  value:
                    pass.mismatch == null
                      ? "–"
                      : `${Math.round(pass.mismatch)}° apart`,
                },
              ]}
            >
              <Scene
                box={[-900, 530, 1160, 880]}
                label={`${names[layout]} rear wheel rolling over a square edge.`}
              >
                <path
                  d={`M-900 ${-GROUND}H${pass.near}V${-(GROUND + BUMP_HEIGHT)}h${BUMP_LENGTH}V${-GROUND}H260V360H-900Z`}
                  className={styles.ground}
                />
                <path
                  d={`M${rest.x} ${-GROUND}V-360`}
                  className={styles.vertical}
                />
                <Wheel centre={pass.axle} turned={pass.rolled} />
                <Chassis layout={layout} travel={pass.travel} />
                <AxlePath layout={layout} faint={pass.impact != null} />
                <PivotMark layout={layout} />
                {pass.impact ? (
                  <>
                    <path
                      d={`M${pass.edge.x} ${-pass.edge.y}L${pass.axle.x} ${-pass.axle.y}`}
                      className={styles.pushLine}
                    />
                    <Arrow
                      from={pass.axle}
                      direction={pass.impact}
                      length={210}
                    />
                    <Arrow
                      from={pass.axle}
                      direction={pass.path}
                      length={210}
                      layout={layout}
                    />
                  </>
                ) : null}
                <Dot centre={pass.axle} layout={layout} />
              </Scene>
            </Panel>
          );
        })}
      </div>
    </Figure>
  );
}

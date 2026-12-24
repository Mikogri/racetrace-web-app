import type { ReactNode } from "react";
import { joinClassNames } from "../../../utils/join-class-names";
import {
  axlePath,
  axleAt,
  BOTTOM_BRACKET,
  CHAINRING_RADIUS,
  PIVOTS,
  swingarmRotation,
  WHEEL_RADIUS,
  type chainLoop,
  type Layout,
  type Point,
} from "./kinematics";
import styles from "./high-pivot.module.css";

/* The model's y points up, the screen's down: every point passes through here once. */
const at = ({ x, y }: Point) => `${x.toFixed(2)} ${(-y).toFixed(2)}`;
const line = (points: readonly Point[]) => `M${points.map(at).join("L")}`;

export function Wheel({ centre, turned }: { centre: Point; turned?: number }) {
  return (
    <g transform={`translate(${at(centre)})`}>
      <circle r={WHEEL_RADIUS - 14} className={styles.tyre} />
      <circle r={WHEEL_RADIUS - 44} className={styles.rim} />
      {turned == null ? null : (
        <g transform={`rotate(${turned.toFixed(1)})`}>
          {[0, 45, 90, 135].map((angle) => (
            <line
              key={angle}
              x1={-(WHEEL_RADIUS - 44)}
              x2={WHEEL_RADIUS - 44}
              transform={`rotate(${angle})`}
              className={styles.spoke}
            />
          ))}
        </g>
      )}
    </g>
  );
}

/** Front triangle, swingarm and shock. The shock is schematic and has no part in the numbers. */
export function Chassis({
  layout,
  travel,
}: {
  layout: Layout;
  travel: number;
}) {
  const pivot = PIVOTS[layout];
  const axle = axleAt(layout, travel);
  const turn = swingarmRotation(layout, travel);
  const arm = { x: -90, y: 110 };
  const shockEnd = {
    x: pivot.x + arm.x * Math.cos(turn) - arm.y * Math.sin(turn),
    y: pivot.y + arm.x * Math.sin(turn) + arm.y * Math.cos(turn),
  };
  const mount = { x: pivot.x + 150, y: pivot.y + 200 };
  const body = {
    x: mount.x + (shockEnd.x - mount.x) * 0.55,
    y: mount.y + (shockEnd.y - mount.y) * 0.55,
  };
  return (
    <>
      <path
        d={`${line([
          BOTTOM_BRACKET,
          { x: -135, y: 420 },
          { x: 375, y: 500 },
          { x: 410, y: 400 },
        ])}Z`}
        className={styles.frame}
      />
      <path d={line([mount, shockEnd])} className={styles.shockShaft} />
      <path d={line([mount, body])} className={styles.shockBody} />
      <path
        d={`${line([pivot, axle, shockEnd])}Z`}
        className={styles.swingarm}
      />
    </>
  );
}

export function AxlePath({
  layout,
  faint = false,
}: {
  layout: Layout;
  faint?: boolean;
}) {
  return (
    <path
      d={line(axlePath(layout))}
      className={joinClassNames(styles.path, faint && styles.faint)}
      data-layout={layout}
    />
  );
}

export function Dot({
  centre,
  layout,
  radius = 13,
}: {
  centre: Point;
  layout: Layout;
  radius?: number;
}) {
  return (
    <circle
      transform={`translate(${at(centre)})`}
      r={radius}
      className={styles.dot}
      data-layout={layout}
    />
  );
}

export function PivotMark({ layout }: { layout: Layout }) {
  return (
    <g transform={`translate(${at(PIVOTS[layout])})`} data-layout={layout}>
      <circle r={24} className={styles.pivotRing} data-layout={layout} />
      <circle r={8} className={styles.dot} data-layout={layout} />
    </g>
  );
}

export function Arrow({
  from,
  direction,
  length,
  className,
  layout,
}: {
  from: Point;
  direction: Point;
  length: number;
  className?: string | undefined;
  layout?: Layout;
}) {
  const angle = (Math.atan2(-direction.y, direction.x) * 180) / Math.PI;
  return (
    <g
      transform={`translate(${at(from)}) rotate(${angle.toFixed(2)})`}
      className={joinClassNames(styles.arrow, className)}
      data-layout={layout}
    >
      <path d={`M0 0H${length - 4}`} />
      <path d={`M${length - 26} -17L${length} 0L${length - 26} 17`} />
    </g>
  );
}

/** The chain with its sprockets; the run between cog and chainring or idler is picked out. */
export function Chain({
  drivetrain,
  layout,
}: {
  drivetrain: ReturnType<typeof chainLoop>;
  layout: Layout;
}) {
  const { arcs, runs } = drivetrain;
  const loop = arcs
    .map(({ pulley, start, end, angle }, index) => {
      const radius = pulley.radius.toFixed(2);
      return `${index === 0 ? "M" : "L"}${at(start)}A${radius} ${radius} 0 ${
        angle > Math.PI ? 1 : 0
      } ${pulley.turn === 1 ? 1 : 0} ${at(end)}`;
    })
    .join("");
  return (
    <>
      {arcs.map(({ pulley }, index) => (
        <circle
          key={index}
          transform={`translate(${at(pulley.at)})`}
          r={pulley.radius - 5}
          className={styles.sprocket}
        />
      ))}
      <path d={`${loop}Z`} className={styles.chain} />
      <path
        d={line([runs[0]!.start, runs[0]!.end])}
        className={styles.upperRun}
        data-layout={layout}
      />
    </>
  );
}

/** The crank, level at rest, and turned back by `kickback` degrees over its faint rest position. */
export function Crank({
  kickback,
  layout,
}: {
  kickback: number;
  layout: Layout;
}) {
  const arm = (
    <>
      <path d="M0 0H150" />
      <path d="M128 0H178" className={styles.pedal} />
    </>
  );
  return (
    <>
      <g className={joinClassNames(styles.crank, styles.crankRest)}>{arm}</g>
      <g
        className={styles.crank}
        data-layout={layout}
        transform={`rotate(${(-kickback).toFixed(2)})`}
      >
        {arm}
      </g>
      <circle r={CHAINRING_RADIUS * 0.22} className={styles.sprocket} />
    </>
  );
}

export function Scene({
  box,
  label,
  children,
}: {
  /** Left, top, width and height in the model's millimetres, y up. */
  box: readonly [number, number, number, number];
  label: string;
  children: ReactNode;
}) {
  const [left, top, width, height] = box;
  return (
    <svg
      viewBox={`${left} ${-top} ${width} ${height}`}
      role="img"
      aria-label={label}
      className={styles.scene}
    >
      {children}
    </svg>
  );
}

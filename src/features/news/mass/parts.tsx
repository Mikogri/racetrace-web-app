import type { ReactNode } from "react";
import type { Tone } from "./examples";
import { LIGHTER } from "./physics";
import styles from "./mass.module.css";

type Point = readonly [number, number];
const line = (...points: Point[]) =>
  `M${points.map(([x, y]) => `${x} ${y}`).join("L")}`;

const REAR: Point = [-600, -370];
const FRONT: Point = [655, -370];
const CRANK: Point = [-150, -345];
const HEAD: Point = [470, -900];
const SEAT: Point = [-300, -760];
const GRIP: Point = [420, -1075];

/**
 * A downhill bike and rider seen from the side, in millimetres, standing on y = 0 between the
 * wheels. The rider's outline widens a little with mass.
 */
export function SideRider({
  tone,
  mass,
  rolled = 0,
}: {
  tone: Tone;
  mass: number;
  /** Distance covered in metres, for the spokes. */
  rolled?: number;
}) {
  const turn = ((rolled / 0.37) * 180) / Math.PI;
  const build = Math.cbrt(mass / LIGHTER) ** 2;
  return (
    <g className={styles.rider} data-tone={tone}>
      {[REAR, FRONT].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r={345} className={styles.tyre} />
          <circle r={302} className={styles.rim} />
          <g transform={`rotate(${(turn % 360).toFixed(1)})`}>
            {[0, 60, 120].map((angle) => (
              <path
                key={angle}
                d="M-302 0H302"
                transform={`rotate(${angle})`}
                className={styles.spoke}
              />
            ))}
          </g>
        </g>
      ))}
      <path
        d={`${line(CRANK, SEAT, HEAD, CRANK)}${line(REAR, CRANK)}${line(REAR, [-260, -640])}${line(SEAT, [-330, -850])}${line([-430, -860], [-230, -850])}`}
        className={styles.frame}
      />
      <path
        d={line([445, -1000], [485, -870], FRONT)}
        className={styles.frame}
      />
      <path d={line([460, -980], GRIP)} className={styles.frame} />
      <path
        d={line([-60, -375], [110, -760], [-400, -1040])}
        className={styles.limb}
        strokeWidth={105 * build}
      />
      <path
        d={line([-385, -1060], [160, -1370])}
        className={styles.limb}
        strokeWidth={190 * build}
      />
      <path
        d={line([170, -1370], [270, -1130], GRIP)}
        className={styles.limb}
        strokeWidth={80 * build}
      />
      <path d={line([-130, -355], [60, -355])} className={styles.shoe} />
      <circle cx={330} cy={-1500} r={135} className={styles.helmet} />
      <path d={line([360, -1590], [530, -1610])} className={styles.peak} />
    </g>
  );
}

/** An arrow from a point, `length` long to the right (negative: to the left). */
export function Arrow({
  x,
  y,
  length,
  tone,
  size = 60,
}: {
  x: number;
  y: number;
  length: number;
  tone: "drive" | "resist";
  size?: number;
}) {
  if (Math.abs(length) < size * 0.4) return null;
  const tip = x + length;
  const back = tip - Math.sign(length) * size;
  return (
    <path
      d={`M${x} ${y}H${tip}M${back} ${y - size * 0.7}L${tip} ${y}L${back} ${y + size * 0.7}`}
      className={styles.arrow}
      data-tone={tone}
    />
  );
}

const WIDTH = 940;
const HEIGHT = 250;
const LEFT = 54;
const RIGHT = WIDTH - 12;
const TOP = 18;
const BOTTOM = HEIGHT - 34;

/** Speed in km/h against time or distance, one line per system with its current point. */
export function SpeedChart({
  label,
  lines,
  maxX,
  unit,
  maxY,
}: {
  label: string;
  lines: ReadonlyArray<{
    tone: Tone;
    points: ReadonlyArray<Point>;
    now: Point;
  }>;
  maxX: number;
  unit: string;
  maxY: number;
}) {
  const px = (x: number) => LEFT + (Math.min(x, maxX) / maxX) * (RIGHT - LEFT);
  const py = (y: number) => BOTTOM - (y / maxY) * (BOTTOM - TOP);
  return (
    <div>
      <p className={styles.chartTitle}>Speed, km/h</p>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={label}
        className={styles.chart}
      >
        {Array.from({ length: Math.floor(maxY / 20) + 1 }, (_, index) => (
          <g key={index}>
            <path
              d={`M${LEFT} ${py(index * 20)}H${RIGHT}`}
              className={styles.grid}
            />
            <text
              x={LEFT - 8}
              y={py(index * 20) + 4}
              textAnchor="end"
              className={styles.tick}
            >
              {index * 20}
            </text>
          </g>
        ))}
        {[0, 0.5, 1].map((share) => (
          <text
            key={share}
            x={px(share * maxX)}
            y={BOTTOM + 24}
            textAnchor={share === 0 ? "start" : share === 1 ? "end" : "middle"}
            className={styles.tick}
          >
            {Math.round(share * maxX)} {unit}
          </text>
        ))}
        {lines.map(({ tone, points }) => (
          <path
            key={tone}
            d={`M${points.map(([x, y]) => `${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("L")}`}
            className={styles.curve}
            data-tone={tone}
          />
        ))}
        {lines.map(({ tone, now }) => (
          <circle
            key={tone}
            cx={px(now[0])}
            cy={py(now[1])}
            r={6}
            className={styles.point}
            data-tone={tone}
          />
        ))}
      </svg>
    </div>
  );
}

/** Two bikes on one stretch of ground, each in its own lane, drawn larger than life. */
export function Lanes({
  label,
  length,
  bikes,
  markers = [],
}: {
  label: string;
  length: number;
  bikes: ReadonlyArray<{
    tone: Tone;
    mass: number;
    at: number;
    trail?: number;
  }>;
  /** Places on a lane, in metres. */
  markers?: ReadonlyArray<{ tone: Tone; at: number }>;
}) {
  // Room for a bike before the start and after the end.
  const px = (metres: number) => 60 + (metres / length) * 820;
  return (
    <svg
      viewBox="0 0 940 190"
      role="img"
      aria-label={label}
      className={styles.chart}
    >
      {bikes.map(({ tone, mass, at, trail = 0 }, index) => {
        const ground = 84 + index * 94;
        return (
          <g key={tone}>
            <path d={`M0 ${ground}H940`} className={styles.lane} />
            {trail > 0 ? (
              <path
                d={`M${px(0)} ${ground}H${px(trail)}`}
                className={styles.trail}
                data-tone={tone}
              />
            ) : null}
            {markers
              .filter((marker) => marker.tone === tone)
              .map((marker) => (
                <path
                  key={marker.at}
                  d={`M${px(marker.at)} ${ground - 74}V${ground}`}
                  className={styles.marker}
                />
              ))}
            <g
              transform={`translate(${px(at).toFixed(1)} ${ground}) scale(0.046)`}
            >
              <SideRider tone={tone} mass={mass} rolled={at} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** A labelled bar. */
export function Bar({
  label,
  value,
  share,
  tone,
}: {
  label: string;
  value: string;
  share: number;
  tone: Tone | "limit";
}) {
  return (
    <div className={styles.bar}>
      <p>
        <span>{label}</span>
        <span className={styles.barValue}>{value}</span>
      </p>
      <div className={styles.barTrack}>
        <span
          data-tone={tone}
          style={{ transform: `scaleX(${Math.min(Math.max(share, 0), 1)})` }}
        />
      </div>
    </div>
  );
}

export function Panels({ children }: { children: ReactNode }) {
  return <div className={styles.panels}>{children}</div>;
}

export function Panel({
  tone,
  name,
  mass,
  children,
}: {
  tone: Tone;
  name: string;
  mass: number;
  children: ReactNode;
}) {
  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle} data-tone={tone}>
        {name}, {mass} kg
      </p>
      {children}
    </div>
  );
}

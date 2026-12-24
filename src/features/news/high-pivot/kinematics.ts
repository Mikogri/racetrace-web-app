/**
 * The geometry behind the High Pivot figures: a rear axle on a rigid swingarm turning about one
 * main pivot. Millimetres, bottom bracket at the origin, x forward, y up, bike facing right.
 * Both layouts share the wheel, the travel and the axle's starting point; only the pivot moves.
 */
export type Point = { x: number; y: number };
export type Layout = "low" | "high";

export const TRAVEL = 200;
export const WHEEL_RADIUS = 370;
export const BOTTOM_BRACKET: Point = { x: 0, y: 0 };
export const PIVOTS: Record<Layout, Point> = {
  low: { x: 15, y: 75 },
  high: { x: 0, y: 190 },
};
const AXLE_AT_REST: Point = { x: -445, y: 25 };

const sprocketRadius = (teeth: number) => (teeth * 12.7) / (2 * Math.PI);
export const CHAINRING_RADIUS = sprocketRadius(34);
export const COG_RADIUS = sprocketRadius(16);
/** As large as the cog, so that turning about it neither winds nor unwinds chain. */
export const IDLER_RADIUS = sprocketRadius(16);
const JOCKEY_RADIUS = sprocketRadius(11);

/** The axle after `travel` mm of vertical wheel travel: a point on a circle about the pivot. */
export function axleAt(layout: Layout, travel: number): Point {
  const pivot = PIVOTS[layout];
  const length = Math.hypot(AXLE_AT_REST.x - pivot.x, AXLE_AT_REST.y - pivot.y);
  const y = AXLE_AT_REST.y + travel;
  return { x: pivot.x - Math.sqrt(length ** 2 - (y - pivot.y) ** 2), y };
}

/** How far the axle sits behind its starting point; negative once it is ahead of it. */
export function rearwardAt(layout: Layout, travel: number) {
  return AXLE_AT_REST.x - axleAt(layout, travel).x;
}

/** The swingarm's rotation from rest, in radians (negative: clockwise, the axle rising). */
export function swingarmRotation(layout: Layout, travel: number) {
  const pivot = PIVOTS[layout];
  const angle = (point: Point) =>
    Math.atan2(pivot.y - point.y, pivot.x - point.x);
  return angle(axleAt(layout, travel)) - angle(AXLE_AT_REST);
}

/** The direction the axle moves in as the suspension compresses further (unit vector). */
export function axleDirection(layout: Layout, travel: number): Point {
  const pivot = PIVOTS[layout];
  const axle = axleAt(layout, travel);
  const length = Math.hypot(axle.x - pivot.x, axle.y - pivot.y);
  return { x: (axle.y - pivot.y) / length, y: (pivot.x - axle.x) / length };
}

export function axlePath(layout: Layout, steps = 40) {
  return Array.from({ length: steps + 1 }, (_, index) =>
    axleAt(layout, (index / steps) * TRAVEL),
  );
}

/* ---------- Chain ---------- */

/** A toothed wheel in the chain's order of travel; `turn` 1 is clockwise, -1 anticlockwise. */
export type Pulley = { at: Point; radius: number; turn: 1 | -1 };

function tangent(from: Pulley, to: Pulley) {
  const dx = to.at.x - from.at.x;
  const dy = to.at.y - from.at.y;
  const distance = Math.hypot(dx, dy);
  const lean = Math.asin(
    (from.turn * from.radius - to.turn * to.radius) / distance,
  );
  const direction = Math.atan2(dy, dx) - lean;
  const normal = { x: -Math.sin(direction), y: Math.cos(direction) };
  const touch = ({ at, radius, turn }: Pulley) => ({
    x: at.x + turn * radius * normal.x,
    y: at.y + turn * radius * normal.y,
  });
  return {
    start: touch(from),
    end: touch(to),
    length: distance * Math.cos(lean),
    direction,
  };
}

const TURN = 2 * Math.PI;
const wrap = (angle: number) => ((angle % TURN) + TURN) % TURN;

/** The closed loop of chain around the pulleys: straight runs and the arcs between them. */
export function chainLoop(pulleys: readonly Pulley[]) {
  const runs = pulleys.map((pulley, index) =>
    tangent(pulley, pulleys[(index + 1) % pulleys.length]!),
  );
  const arcs = pulleys.map((pulley, index) => {
    const incoming = runs[(index + runs.length - 1) % runs.length]!;
    const outgoing = runs[index]!;
    return {
      pulley,
      start: incoming.end,
      end: outgoing.start,
      angle: wrap(pulley.turn * (incoming.direction - outgoing.direction)),
    };
  });
  const length =
    runs.reduce((sum, run) => sum + run.length, 0) +
    arcs.reduce((sum, arc) => sum + arc.angle * arc.pulley.radius, 0);
  return { runs, arcs, length };
}

/** What the upper run ends on: the chainring, or an idler turning on the main pivot. */
function upperRunEnd(layout: Layout, idler: boolean): Pulley {
  return idler
    ? { at: PIVOTS[layout], radius: IDLER_RADIUS, turn: 1 }
    : { at: BOTTOM_BRACKET, radius: CHAINRING_RADIUS, turn: 1 };
}

const cogAt = (layout: Layout, travel: number): Pulley => ({
  at: axleAt(layout, travel),
  radius: COG_RADIUS,
  turn: 1,
});

/**
 * Upper chain growth in mm: the chain the cranks must give back if the cassette is held still
 * (freehub engaged, wheel not turning). The longer run counts, and so does the chain wound on or
 * off the two sprockets as the run changes its angle.
 */
export function chainGrowth(layout: Layout, travel: number, idler: boolean) {
  const end = upperRunEnd(layout, idler);
  const rest = tangent(cogAt(layout, 0), end);
  const now = tangent(cogAt(layout, travel), end);
  return (
    now.length -
    rest.length +
    (end.radius - COG_RADIUS) * (now.direction - rest.direction)
  );
}

/** The backward crank rotation that chain growth asks for, in degrees. */
export function pedalKickback(layout: Layout, travel: number, idler: boolean) {
  return (
    (chainGrowth(layout, travel, idler) / CHAINRING_RADIUS) * (180 / Math.PI)
  );
}

const CAGE_LENGTH = 95;
const CAGE_AT_REST = (-150 * Math.PI) / 180;

function drivetrainWithCage(
  layout: Layout,
  travel: number,
  idler: boolean,
  cage: number,
) {
  const cog = cogAt(layout, travel);
  const guide = { x: cog.at.x + 14, y: cog.at.y - 66 };
  const pulleys: Pulley[] = [
    cog,
    ...(idler ? [upperRunEnd(layout, true)] : []),
    { at: BOTTOM_BRACKET, radius: CHAINRING_RADIUS, turn: 1 },
    {
      at: {
        x: guide.x + CAGE_LENGTH * Math.cos(cage),
        y: guide.y + CAGE_LENGTH * Math.sin(cage),
      },
      radius: JOCKEY_RADIUS,
      turn: 1,
    },
    { at: guide, radius: JOCKEY_RADIUS, turn: -1 },
  ];
  return { pulleys, ...chainLoop(pulleys) };
}

/**
 * The whole chain at a point in the travel. Its length never changes: the derailleur cage swings
 * forward by as much as the suspension asks for.
 */
export function drivetrainAt(layout: Layout, travel: number, idler: boolean) {
  const { length } = drivetrainWithCage(layout, 0, idler, CAGE_AT_REST);
  let back = CAGE_AT_REST - 0.6;
  let forward = -0.05;
  for (let step = 0; step < 30; step += 1) {
    const cage = (back + forward) / 2;
    if (drivetrainWithCage(layout, travel, idler, cage).length > length)
      back = cage;
    else forward = cage;
  }
  return drivetrainWithCage(layout, travel, idler, (back + forward) / 2);
}

/* ---------- Square-edged bump ---------- */

/** Where the wheel sits in its travel under the rider before the bump. */
export const SAG = 50;
export const BUMP_HEIGHT = 90;
export const BUMP_LENGTH = 260;
export const GROUND = AXLE_AT_REST.y + SAG - WHEEL_RADIUS;
/** The bump's near edge at the start and the end of the pass, as seen from the frame. */
const BUMP_FROM = 60;
const BUMP_TO = -1000;

/** How far a wheel centred at `x` is lifted when it rolls over the bump without a gap. */
function liftAt(x: number, near: number) {
  const far = near + BUMP_LENGTH;
  const gap = x < near ? near - x : x > far ? x - far : 0;
  if (gap >= WHEEL_RADIUS) return 0;
  return Math.max(
    0,
    Math.sqrt(WHEEL_RADIUS ** 2 - gap ** 2) - (WHEEL_RADIUS - BUMP_HEIGHT),
  );
}

/**
 * The rear wheel during a pass (`progress` 0–1) with the frame moving forward level and at a
 * constant speed: the travel at which the wheel, held to its axle path, just touches the ground.
 * While it climbs the near edge, `impact` is the direction of the push from edge to axle.
 */
export function bumpPass(layout: Layout, progress: number) {
  const near = BUMP_FROM + (BUMP_TO - BUMP_FROM) * progress;
  let low = 0;
  let high = TRAVEL;
  for (let step = 0; step < 30; step += 1) {
    const travel = (low + high) / 2;
    if (travel - SAG < liftAt(axleAt(layout, travel).x, near)) low = travel;
    else high = travel;
  }
  const travel = (low + high) / 2;
  const axle = axleAt(layout, travel);
  const climbing = axle.x < near && travel - SAG > 0.5;
  const edge = { x: near, y: GROUND + BUMP_HEIGHT };
  const reach = Math.hypot(axle.x - edge.x, axle.y - edge.y);
  const impact = climbing
    ? { x: (axle.x - edge.x) / reach, y: (axle.y - edge.y) / reach }
    : null;
  const path = axleDirection(layout, travel);
  return {
    near,
    travel,
    axle,
    edge,
    impact,
    path,
    /** Degrees between the push and the way the axle can move. */
    mismatch: impact
      ? (Math.acos(impact.x * path.x + impact.y * path.y) * 180) / Math.PI
      : null,
    rolled: ((BUMP_FROM - near) / WHEEL_RADIUS) * (180 / Math.PI),
  };
}

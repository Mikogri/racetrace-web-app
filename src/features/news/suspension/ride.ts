import { airSpring, restingTravel, TRAVEL } from "./springs";

/**
 * A bike rolling over a fixed piece of ground at constant speed, seen from the side: a rigid body
 * (bike and rider) that moves up and down and pitches, on one or two sprung wheels with tyres. SI
 * units. Suspension acts vertically and the rider does not move, so it shows how settings change
 * the behaviour, not what a real bike or rider would do.
 */
const GRAVITY = 9.81;
const STEP = 0.0005;
const TYRE_RATE = 160_000;
const TYRE_DAMPING = 180;
const WHEEL_MASS = 5;
const STOP_RATE = 250_000;
const FULL = TRAVEL / 1000;
export const WHEEL_RADIUS = 0.37;
/** Ground and results are stored at this spacing, in metres. */
export const SPACING = 0.02;

export type Setup = {
  /** Spring force, as a multiple of the reference spring. */
  spring: number;
  /** Damping, 0 (open) to 10 (closed). */
  compression: number;
  rebound: number;
};

export type Terrain = {
  length: number;
  ground: Float64Array;
  /** Height of the axle above a flat start as the wheel rolls on the ground without a tyre. */
  rolled: Float64Array;
};

function terrain(length: number, height: (x: number) => number): Terrain {
  const count = Math.round(length / SPACING) + 1;
  const ground = Float64Array.from({ length: count }, (_, index) =>
    height(index * SPACING),
  );
  const reach = Math.floor(WHEEL_RADIUS / SPACING);
  const rolled = ground.map((_, index) => {
    let top = -Infinity;
    for (let offset = -reach; offset <= reach; offset += 1) {
      const under = ground[Math.min(Math.max(index + offset, 0), count - 1)]!;
      const drop = Math.sqrt(WHEEL_RADIUS ** 2 - (offset * SPACING) ** 2);
      top = Math.max(top, under + drop - WHEEL_RADIUS);
    }
    return top;
  });
  return { length, ground, rolled };
}

/** A rounded bump of the given height and length centred at `at`. */
const bump = (x: number, at: number, height: number, length: number) =>
  Math.abs(x - at) < length / 2
    ? height * Math.cos((Math.PI * (x - at)) / length) ** 2
    : 0;

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

export const REPEATED_HITS = [3, 4.3, 5.6, 6.9, 8.2, 9.5, 10.8];
/** Seven equal bumps in a row, then smooth ground. */
export const repeatedHits = terrain(17, (x) =>
  sum(REPEATED_HITS.map((at) => bump(x, at, 0.09, 0.6))),
);

/** Slope that changes evenly between the given places, added up into a height. */
function slopes(x: number, places: ReadonlyArray<readonly [number, number]>) {
  let height = 0;
  for (let index = 1; index < places.length; index += 1) {
    const [from, before] = places[index - 1]!;
    const [to, after] = places[index]!;
    if (x <= from) break;
    const part = Math.min(x, to) - from;
    height +=
      before * part + ((after - before) * part ** 2) / (2 * (to - from));
  }
  return height;
}

export const TRACK_PARTS = [
  { label: "Roots", from: 3, to: 9.5 },
  { label: "Dip", from: 18, to: 22 },
  { label: "Rocks", from: 22, to: 27 },
] as const;
/** Roots, a steepening descent into a hard compression, and rocks straight after it. */
export const raceTrack = terrain(34, (x) => {
  const roots = sum(
    [3.5, 4.8, 6.1, 7.4, 8.7].map((at) => bump(x, at, 0.06, 0.45)),
  );
  const rocks = sum([23, 24.5, 26].map((at) => bump(x, at, 0.1, 0.7)));
  return (
    roots +
    rocks +
    slopes(x, [
      [10, 0],
      [18, -0.28],
      [20.6, 0],
      [34, 0],
    ])
  );
});

type Axle = {
  /** Distance ahead of the centre of mass. */
  arm: number;
  /** Share of the weight it carries at rest. */
  share: number;
};
export type Vehicle = {
  mass: number;
  inertia: number;
  axles: readonly Axle[];
};
/** One wheel with half a bike and rider on it. */
export const singleWheel: Vehicle = {
  mass: 42,
  inertia: Infinity,
  axles: [{ arm: 0, share: 1 }],
};
export const FRONT_ARM = 0.69;
export const REAR_ARM = 0.56;
export const wholeBike: Vehicle = {
  mass: 84,
  inertia: 16,
  axles: [
    { arm: -REAR_ARM, share: FRONT_ARM / (FRONT_ARM + REAR_ARM) },
    { arm: FRONT_ARM, share: REAR_ARM / (FRONT_ARM + REAR_ARM) },
  ],
};

/** The reference spring, matched to 42 kg; each axle's is scaled to the weight it carries. */
const REFERENCE = { psi: 85, tokens: 2 };
export const springForce = (travel: number, spring: number) =>
  spring * airSpring(Math.min(Math.max(travel, 0), TRAVEL), REFERENCE).force;

/** Damping force for 42 kg: steep at low shaft speeds, flatter once the valves open. */
export function damperForce(
  shaftSpeed: number,
  { compression, rebound }: Pick<Setup, "compression" | "rebound">,
) {
  const speed = Math.abs(shaftSpeed);
  if (shaftSpeed >= 0) {
    const rate = 120 + 130 * compression;
    const knee = 0.25;
    return rate * (Math.min(speed, knee) + 0.35 * Math.max(speed - knee, 0));
  }
  const rate = 130 * 1.38 ** rebound;
  const knee = 0.6;
  return -rate * (Math.min(speed, knee) + 0.6 * Math.max(speed - knee, 0));
}

export type WheelTrace = {
  /** Suspension travel in use, mm. */
  travel: Float32Array;
  axle: Float32Array;
  /** Shaft speed, m/s, positive in compression. */
  shaft: Float32Array;
  /** Whether the tyre touches the ground. */
  contact: Uint8Array;
};
export type Ride = {
  body: Float32Array;
  pitch: Float32Array;
  wheels: WheelTrace[];
  /** Travel used at rest, mm. */
  sag: number;
  /** Bottom-outs over the whole pass, all wheels together. */
  bottomOuts: number;
};

/** Rides over the terrain; results are indexed by the distance of the centre of mass. */
export function ride(
  { ground, rolled }: Terrain,
  vehicle: Vehicle,
  setup: Setup,
  speed: number,
): Ride {
  const count = ground.length;
  const heightAt = (x: number) => {
    const place = Math.min(Math.max(x / SPACING, 0), count - 1.001);
    const index = Math.floor(place);
    const part = place - index;
    return rolled[index]! * (1 - part) + rolled[index + 1]! * part;
  };
  const sag = restingTravel(
    (travel) => springForce(travel, setup.spring),
    42 * GRAVITY,
  );
  const weight = vehicle.mass * GRAVITY;
  // Heights above the resting place of a stiff bike with its suspension extended.
  const wheels = vehicle.axles.map(({ arm, share }) => ({
    arm,
    scale: (vehicle.mass * share) / 42,
    height: -(weight * share + WHEEL_MASS * GRAVITY) / TYRE_RATE,
    speed: 0,
    bottomed: false,
    lastGround: heightAt(0),
  }));
  let body = wheels[0]!.height - sag / 1000;
  let bodySpeed = 0;
  let pitch = 0;
  let pitchSpeed = 0;
  let bottomOuts = 0;
  const result: Ride = {
    body: new Float32Array(count),
    pitch: new Float32Array(count),
    wheels: wheels.map(() => ({
      travel: new Float32Array(count),
      axle: new Float32Array(count),
      shaft: new Float32Array(count),
      contact: new Uint8Array(count),
    })),
    sag,
    bottomOuts: 0,
  };
  let stored = 0;
  for (let step = 0; stored < count; step += 1) {
    const x = step * STEP * speed;
    const store = x >= stored * SPACING;
    let lift = -weight;
    let turn = 0;
    wheels.forEach((wheel, index) => {
      const travel = wheel.height - (body + pitch * wheel.arm);
      const shaft = wheel.speed - (bodySpeed + pitchSpeed * wheel.arm);
      let force =
        wheel.scale *
        (springForce(travel * 1000, setup.spring) + damperForce(shaft, setup));
      // Rubber stops at both ends of the travel.
      if (travel > FULL) force += STOP_RATE * (travel - FULL) + 600 * shaft;
      if (travel < 0) force += STOP_RATE * travel + 600 * shaft;
      const under = heightAt(x + wheel.arm);
      const squash = under - wheel.height;
      const squashSpeed = (under - wheel.lastGround) / STEP - wheel.speed;
      wheel.lastGround = under;
      const push =
        squash > 0
          ? Math.max(TYRE_RATE * squash + TYRE_DAMPING * squashSpeed, 0)
          : 0;
      if (travel >= FULL && !wheel.bottomed) {
        wheel.bottomed = true;
        bottomOuts += 1;
      } else if (travel < FULL * 0.9) wheel.bottomed = false;
      if (store) {
        const trace = result.wheels[index]!;
        trace.travel[stored] = Math.min(Math.max(travel, 0), FULL) * 1000;
        trace.axle[stored] = wheel.height;
        trace.shaft[stored] = shaft;
        trace.contact[stored] = push > 0 ? 1 : 0;
      }
      wheel.speed += ((push - force) / WHEEL_MASS - GRAVITY) * STEP;
      wheel.height += wheel.speed * STEP;
      lift += force;
      turn += force * wheel.arm;
    });
    if (store) {
      result.body[stored] = body;
      result.pitch[stored] = pitch;
      stored += 1;
    }
    bodySpeed += (lift / vehicle.mass) * STEP;
    body += bodySpeed * STEP;
    pitchSpeed += (turn / vehicle.inertia) * STEP;
    pitch += pitchSpeed * STEP;
  }
  return { ...result, bottomOuts };
}

const between = (values: ArrayLike<number>, from: number, to: number) =>
  Array.from(values).slice(
    Math.round(from / SPACING),
    Math.round(to / SPACING) + 1,
  );

/** Deepest and mean travel between two places, mm, over all wheels. */
export function travelBetween(result: Ride, from: number, to: number) {
  const values = result.wheels.flatMap(({ travel }) =>
    between(travel, from, to),
  );
  return {
    deepest: Math.max(...values),
    mean: sum(values) / values.length,
  };
}

/** Share of the distance with the tyres on the ground, 0–1. */
export function contactShare(result: Ride) {
  const values = result.wheels.flatMap(({ contact }) => Array.from(contact));
  return sum(values) / values.length;
}

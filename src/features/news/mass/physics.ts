/**
 * The models behind the rider weight figures: a rider and bike as one point mass. The examples in
 * the text come from the same functions, so the story and its figures cannot disagree.
 */
export const GRAVITY = 9.81;
export const AIR_DENSITY = 1.2;
export const LIGHTER = 83;
export const HEAVIER = 113;
/** Drag area that gives the 85 N of the story's example at 60 km/h. */
export const DRAG_AREA = 0.51;
/** Rolling and terrain losses as a share of the load on the wheels. */
export const LOSSES = 0.03;

export const metresPerSecond = (kmh: number) => kmh / 3.6;
export const kmh = (speed: number) => speed * 3.6;

export const dragForce = (speed: number, dragArea = DRAG_AREA) =>
  0.5 * AIR_DENSITY * dragArea * speed * speed;
export const momentum = (mass: number, speed: number) => mass * speed;
export const kineticEnergy = (mass: number, speed: number) =>
  0.5 * mass * speed * speed;
export const corneringForce = (mass: number, speed: number, radius: number) =>
  (mass * speed * speed) / radius;

export type System = { mass: number; dragArea: number };
/** `grade` is the slope as rise over run (0.2 = 20%). */
export type Ground = { grade: number; losses: number };

export function forces(
  { mass, dragArea }: System,
  { grade, losses }: Ground,
  speed: number,
) {
  const angle = Math.atan(grade);
  const weight = mass * GRAVITY;
  const gravity = weight * Math.sin(angle);
  const drag = dragForce(speed, dragArea);
  const rolling =
    speed > 0 || grade > losses ? weight * Math.cos(angle) * losses : 0;
  return {
    gravity,
    drag,
    rolling,
    acceleration: (gravity - drag - rolling) / mass,
  };
}

/** The speed at which drag and losses balance the slope; 0 if the slope is too shallow to roll. */
export function terminalSpeed(system: System, ground: Ground) {
  const { gravity } = forces(system, ground, 0);
  const angle = Math.atan(ground.grade);
  const pull =
    gravity - system.mass * GRAVITY * Math.cos(angle) * ground.losses;
  return Math.sqrt(Math.max(pull, 0) / dragForce(1, system.dragArea));
}

const STEP = 0.02;
export type Roll = { speed: number[]; distance: number[] };

/** Coasting without pedalling or braking, sampled every `STEP` seconds. */
export function roll(
  system: System,
  ground: Ground,
  from: number,
  seconds: number,
): Roll {
  const speed = [from];
  const distance = [0];
  for (let index = 1; index <= Math.round(seconds / STEP); index += 1) {
    const before = speed[index - 1]!;
    const middle = Math.max(
      before + (forces(system, ground, before).acceleration * STEP) / 2,
      0,
    );
    const after = Math.max(
      before + forces(system, ground, middle).acceleration * STEP,
      0,
    );
    speed.push(after);
    distance.push(distance[index - 1]! + ((before + after) / 2) * STEP);
  }
  return { speed, distance };
}

/** A sampled value at a time, interpolated. */
export function sampleAt(values: readonly number[], time: number) {
  const place = Math.min(Math.max(time / STEP, 0), values.length - 1);
  const index = Math.floor(place);
  const from = values[index]!;
  return from + ((values[index + 1] ?? from) - from) * (place - index);
}

/** The speed after a distance; 0 if the system stops before it. */
export function speedAfter(run: Roll, distance: number) {
  const index = run.distance.findIndex((value) => value >= distance);
  return index < 0 ? 0 : run.speed[index]!;
}

/** Braking force held steady, or as much as an ideal tyre can pass to level ground. */
export type Brakes =
  { limit: "force"; force: number } | { limit: "grip"; grip: number };

export function brake(mass: number, from: number, to: number, brakes: Brakes) {
  const force =
    brakes.limit === "force" ? brakes.force : brakes.grip * mass * GRAVITY;
  const deceleration = force / mass;
  return {
    force,
    deceleration,
    energy: kineticEnergy(mass, from) - kineticEnergy(mass, to),
    distance: (from * from - to * to) / (2 * deceleration),
    seconds: (from - to) / deceleration,
  };
}

/** A flat corner: the sideways force the line needs against what an ideal tyre can give. */
export function corner(
  mass: number,
  speed: number,
  radius: number,
  grip: number,
) {
  const needed = corneringForce(mass, speed, radius);
  const available = grip * mass * GRAVITY;
  const holds = needed <= available;
  return {
    needed,
    available,
    holds,
    /** The arc really ridden: the grip limit sets it once the line asks for more. */
    ridden: holds ? radius : (mass * speed * speed) / available,
  };
}

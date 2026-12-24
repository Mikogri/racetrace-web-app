import type { BoardTeam } from "./transfer-board";

/** A point in the map's world space (x along time, y up, z towards the viewer). */
export type Vec3 = readonly [number, number, number];

export type Camera = {
  /** Rotation around the vertical axis, radians. */
  yaw: number;
  /** Rotation around the horizontal axis, radians. */
  pitch: number;
  zoom: number;
};

export type Projected = { x: number; y: number; depth: number; scale: number };

/** FNV-1a: a stable 32-bit hash, so every id always gets the same shape. */
export function hashString(value: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Mulberry32: a small seeded generator returning numbers in [0, 1). */
export function seeded(seed: string) {
  let state = hashString(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const length = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const normalize = (a: Vec3): Vec3 => {
  const size = length(a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Two unit vectors perpendicular to `direction` and to each other. */
function basis(direction: Vec3): [Vec3, Vec3] {
  const forward = normalize(direction);
  const helper: Vec3 = Math.abs(forward[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = normalize(cross(forward, helper));
  return [u, cross(forward, u)];
}

/** Colours along time, oldest to newest: cyan, violet, red, amber. */
export const eraColors = [
  [62, 198, 214],
  [142, 124, 240],
  [229, 72, 77],
  [245, 165, 36],
] as const;

/** The colour at `t` (0 = oldest, 1 = newest) between the era colours, as `[r, g, b]`. */
export function eraColor(t: number): [number, number, number] {
  const scaled = Math.min(1, Math.max(0, t)) * (eraColors.length - 1);
  const index = Math.min(eraColors.length - 2, Math.floor(scaled));
  const local = scaled - index;
  const a = eraColors[index]!;
  const b = eraColors[index + 1]!;
  return [0, 1, 2].map((channel) =>
    Math.round(a[channel]! + (b[channel]! - a[channel]!) * local),
  ) as [number, number, number];
}

const arms = 3;

/**
 * Places teams as a spiral galaxy: time runs from the centre (the first team on the map) out to
 * the rim (the latest), along three arms that wind as they go. Arm, a small sideways scatter and
 * the height above the disc come from the team id, so the shape is the same on every visit. Each
 * team also gets its time `t` (0–1) for its colour and the time rings.
 */
export function placeTeams(teams: readonly BoardTeam[]) {
  const ordered = [...teams].sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  );
  const radius = Math.max(260, Math.sqrt(ordered.length) * 62);
  const positions = new Map<string, Vec3>();
  const time = new Map<string, number>();
  ordered.forEach((team, index) => {
    const random = seeded(`team:${team.id}`);
    const t = ordered.length > 1 ? index / (ordered.length - 1) : 0.5;
    const arm = Math.floor(random() * arms);
    const distance =
      radius * (0.1 + 0.9 * t) + (random() - 0.5) * radius * 0.08;
    const angle =
      (arm * Math.PI * 2) / arms + t * Math.PI * 2.2 + (random() - 0.5) * 0.45;
    // Thicker near the core, flatter at the rim.
    const height =
      (random() + random() + random() - 1.5) * radius * 0.16 * (1 - t * 0.6);
    positions.set(team.id, [
      Math.cos(angle) * distance,
      height,
      Math.sin(angle) * distance,
    ]);
    time.set(team.id, t);
  });
  /** The disc radius at time `t`, for the time rings. */
  const ringRadius = (t: number) => radius * (0.1 + 0.9 * t);
  return { positions, time, radius, ringRadius, order: ordered };
}

/**
 * A rider's move as a 3D curve with its own shape, chosen and sized from `seed` (the link id), so
 * it is different from its neighbours but the same on every visit: a bowed arc, an S-bend, a
 * spiral around the straight line, or a wandering line.
 */
export function linkCurve(from: Vec3, to: Vec3, seed: string, samples = 40) {
  const random = seeded(seed);
  const shape = Math.floor(random() * 4);
  const direction = sub(to, from);
  const distance = length(direction);
  const [u, v] = basis(direction);
  const phase = random() * Math.PI * 2;
  const amplitude = distance * (0.12 + random() * 0.35);
  const turns = 1 + Math.floor(random() * 3);
  const waves = [1 + random() * 2.5, 1 + random() * 2.5];
  const waveShift = [random() * Math.PI * 2, random() * Math.PI * 2];

  const points: Vec3[] = [];
  for (let step = 0; step <= samples; step += 1) {
    const t = step / samples;
    const base = add(from, scale(direction, t));
    const envelope = Math.sin(Math.PI * t);
    let offset: Vec3;
    if (shape === 0) {
      offset = add(
        scale(u, Math.cos(phase) * amplitude * envelope),
        scale(v, Math.sin(phase) * amplitude * envelope),
      );
    } else if (shape === 1) {
      const bend = amplitude * 0.7 * Math.sin(Math.PI * 2 * t);
      offset = add(
        scale(u, Math.cos(phase) * bend),
        scale(v, Math.sin(phase) * bend),
      );
    } else if (shape === 2) {
      const angle = phase + turns * Math.PI * 2 * t;
      const radius = Math.min(70, amplitude * 0.4) * envelope;
      offset = add(
        scale(u, Math.cos(angle) * radius),
        scale(v, Math.sin(angle) * radius),
      );
    } else {
      const radius = amplitude * 0.45 * envelope;
      offset = add(
        scale(u, Math.sin(waves[0]! * Math.PI * t + waveShift[0]!) * radius),
        scale(v, Math.sin(waves[1]! * Math.PI * t + waveShift[1]!) * radius),
      );
    }
    points.push(add(base, offset));
  }
  return points;
}

/**
 * A new rider's short line: it starts in empty space in a direction taken from `seed` and bends
 * into the team, as if the rider came from nowhere.
 */
export function arrivalCurve(to: Vec3, seed: string, samples = 16) {
  const random = seeded(seed);
  const theta = random() * Math.PI * 2;
  const z = random() * 2 - 1;
  const ring = Math.sqrt(1 - z * z);
  const outward: Vec3 = [Math.cos(theta) * ring, Math.sin(theta) * ring, z];
  const start = add(to, scale(outward, 70 + random() * 80));
  return linkCurve(start, to, `${seed}:arc`, samples);
}

/** Rotates a world point by the camera (yaw, then pitch). */
export function rotate(
  point: Vec3,
  camera: Pick<Camera, "yaw" | "pitch">,
): Vec3 {
  const [x, y, z] = point;
  const cosYaw = Math.cos(camera.yaw);
  const sinYaw = Math.sin(camera.yaw);
  const x1 = x * cosYaw + z * sinYaw;
  const z1 = -x * sinYaw + z * cosYaw;
  const cosPitch = Math.cos(camera.pitch);
  const sinPitch = Math.sin(camera.pitch);
  return [x1, y * cosPitch - z1 * sinPitch, y * sinPitch + z1 * cosPitch];
}

/**
 * Perspective projection onto a canvas of `width` × `height`: the camera looks at the origin from
 * `distance`, and `zoom` scales the focal length. `depth` is 0 at the far edge of the scene and 1
 * at the near edge, for fading distant lines.
 */
export function project(
  point: Vec3,
  camera: Camera,
  width: number,
  height: number,
  distance: number,
  radius: number,
): Projected {
  const [x, y, z] = rotate(point, camera);
  const focal = Math.min(width, height) * 1.7 * camera.zoom;
  const scaleFactor = focal / Math.max(1, distance - z);
  return {
    x: width / 2 + x * scaleFactor,
    y: height / 2 - y * scaleFactor,
    depth: Math.min(1, Math.max(0, (z + radius) / (radius * 2))),
    scale: scaleFactor,
  };
}

/** Distance from point p to the segment a–b, in screen pixels. */
export function segmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared),
        );
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

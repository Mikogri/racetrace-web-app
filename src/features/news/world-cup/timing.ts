/** Made-up runs against a made-up field: cumulative seconds at four splits and the finish. */
export const timingPoints = [
  "Split 1",
  "Split 2",
  "Split 3",
  "Split 4",
  "Finish",
] as const;

export const leaderTimes = [32.41, 71.88, 108.35, 149.12, 184.66] as const;

/** How far behind the leader the riders already down finished; they lost it evenly. */
const fieldGaps = [0, 0.84, 1.37, 2.05, 2.91, 3.66, 4.8, 6.02] as const;

export type RunKind = "strong" | "fade" | "dnf";

const runs: Record<RunKind, { gaps: readonly number[]; stopsAt?: number }> = {
  strong: { gaps: [0.62, 0.94, 0.71, 0.18, -0.37] },
  fade: { gaps: [-0.41, -0.58, -0.33, 0.36, 1.12] },
  dnf: { gaps: [0.15, -0.22], stopsAt: 92 },
};

export type TimingRow = {
  time: number;
  gap: number;
  position: number;
  /** Time since the split before, and the part of it won or lost against the leader. */
  sector: number;
  sectorGap: number;
};

/** The run as the timing screen shows it, one row for each split the rider reaches. */
export function timingRows(kind: RunKind): TimingRow[] {
  const { gaps } = runs[kind];
  const total = leaderTimes.at(-1)!;
  return gaps.map((gap, index) => {
    const leader = leaderTimes[index]!;
    const time = leader + gap;
    const before = index === 0 ? 0 : leaderTimes[index - 1]! + gaps[index - 1]!;
    const faster = fieldGaps.filter(
      (fieldGap) => (fieldGap * leader) / total < gap,
    );
    return {
      time,
      gap,
      position: faster.length + 1,
      sector: time - before,
      sectorGap: gap - (index === 0 ? 0 : gaps[index - 1]!),
    };
  });
}

/** When the run ends: at the line, or where the rider stops. */
export const runEnd = (kind: RunKind) =>
  runs[kind].stopsAt ?? timingRows(kind).at(-1)!.time;

/** Where the splits stand along the course, 0–1. */
export const splitPlaces = [0.17, 0.4, 0.59, 0.81, 1] as const;

/** The rider's place on the course, 0–1, after so many seconds. */
export function courseProgress(kind: RunKind, seconds: number) {
  const time = Math.min(seconds, runEnd(kind));
  const reached = timingRows(kind).map((row) => row.time);
  const times = leaderTimes.map((leader, index) => reached[index] ?? leader);
  const next = times.findIndex((split) => time < split);
  if (next === -1) return 1;
  const fromTime = next === 0 ? 0 : times[next - 1]!;
  const fromPlace = next === 0 ? 0 : splitPlaces[next - 1]!;
  const share = (time - fromTime) / (times[next]! - fromTime);
  return fromPlace + share * (splitPlaces[next]! - fromPlace);
}

/** `3:04.290`, or `32.410` below a minute. */
export function clock(seconds: number, digits = 3) {
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds - minutes * 60).toFixed(digits);
  return minutes === 0
    ? rest
    : `${minutes}:${rest.padStart(digits > 0 ? digits + 3 : 2, "0")}`;
}

export const signed = (gap: number) =>
  `${gap < 0 ? "−" : "+"}${Math.abs(gap).toFixed(3)}`;

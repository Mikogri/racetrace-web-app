import { useId } from "react";
import type { ReactNode } from "react";
import { RAINBOW } from "./rider-card-rainbow";
import styles from "./rider-card.module.css";

type Tier = "champion" | "cup" | "legend" | "ruby" | "sapphire";

const W = 400;
const H = 590;

/**
 * How spectacular the background is, 0..1, rising with the overall rating: flat below 70, full at 99.
 * The tier only sets the colours.
 */
function backgroundIntensity(overall: number | null | undefined) {
  return Math.min(1, Math.max(0, ((overall ?? 0) - 70) / 29));
}

const tones = [styles.bgAccent, styles.bgLight, styles.bgDeep];

/** FNV-1a hash of the seed string, so the same rider always gets the same pattern. */
function hash(seed: string) {
  let value = 2166136261;
  for (let index = 0; index < seed.length; index++) {
    value ^= seed.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

/** Mulberry32: small deterministic PRNG returning numbers in [0, 1). */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = {
  range: (min: number, max: number) => number;
  int: (min: number, max: number) => number;
  pick: <T>(items: readonly T[]) => T;
};

function rng(seed: string): Rng {
  const next = random(hash(seed));
  const range = (min: number, max: number) => min + next() * (max - min);
  return {
    range,
    int: (min, max) => Math.floor(range(min, max + 1)),
    pick: (items) => items[Math.floor(next() * items.length)]!,
  };
}

/** Wide flowing bands with thin lines along them. */
function ribbons(r: Rng, density: number): ReactNode[] {
  const count = Math.round(3 * density);
  const tilt = r.range(-0.6, 0.6);
  return Array.from({ length: count }, (_, index) => {
    const y = r.range(-40, H + 40);
    const d = `M-40 ${y} C${r.range(60, 160)} ${y + r.range(-160, 160)} ${r.range(240, 340)} ${y + r.range(-160, 160)} ${W + 40} ${y + tilt * W + r.range(-80, 80)}`;
    return (
      <g key={`r${index}`} className={r.pick(tones)}>
        <path d={d} className={styles.bgBand} strokeWidth={r.range(18, 60)} />
        <path
          d={d}
          className={styles.bgLine}
          transform={`translate(0 ${r.range(-14, 14)})`}
        />
      </g>
    );
  });
}

/** Angular shards fanning out from a focal point. */
function shards(r: Rng, density: number): ReactNode[] {
  const cx = r.range(0, W);
  const cy = r.range(0, H * 0.6);
  const count = Math.round(7 * density);
  return Array.from({ length: count }, (_, index) => {
    const a = r.range(0, Math.PI * 2);
    const spread = r.range(0.08, 0.3);
    const length = r.range(260, 640);
    const far = r.range(0.6, 1);
    return (
      <path
        key={`s${index}`}
        className={`${r.pick(tones)} ${styles.bgShard}`}
        d={`M${cx} ${cy} L${cx + Math.cos(a) * length} ${cy + Math.sin(a) * length} L${cx + Math.cos(a + spread) * length * far} ${cy + Math.sin(a + spread) * length * far} Z`}
      />
    );
  });
}

/** Wobbly contour rings around one or two peaks. */
function contours(r: Rng, density: number): ReactNode[] {
  const peaks = r.int(1, 2);
  return Array.from({ length: peaks }, (_, peak) => {
    const cx = r.range(0, W);
    const cy = r.range(0, H);
    const phase = r.range(0, Math.PI * 2);
    const rings = Math.round(r.range(7, 11) * density);
    const step = r.range(16, 26);
    const tone = r.pick(tones);
    return Array.from({ length: rings }, (_, ring) => {
      let d = "";
      for (let index = 0; index <= 60; index++) {
        const angle = (index / 60) * Math.PI * 2;
        const radius =
          (ring + 1) *
          step *
          (1 + 0.18 * Math.sin(3 * angle + phase + ring * 0.3));
        d += `${index ? "L" : "M"}${(cx + Math.cos(angle) * radius).toFixed(1)} ${(cy + Math.sin(angle) * radius * 0.85).toFixed(1)} `;
      }
      return (
        <path
          key={`c${peak}-${ring}`}
          className={`${tone} ${styles.bgLine}`}
          d={`${d}Z`}
        />
      );
    });
  });
}

/** Parallel speed streaks at one angle, of varying length and weight. */
function streaks(r: Rng, density: number): ReactNode[] {
  const angle = r.range(-40, 40) + (r.range(0, 1) < 0.5 ? 0 : 180);
  const count = Math.round(16 * density);
  return [
    <g key="streaks" transform={`rotate(${angle} ${W / 2} ${H / 2})`}>
      {Array.from({ length: count }, (_, index) => {
        const y = r.range(-200, H + 200);
        const x = r.range(-200, W);
        return (
          <path
            key={index}
            className={`${r.pick(tones)} ${styles.bgBand}`}
            strokeWidth={r.range(1, 14)}
            d={`M${x} ${y} H${x + r.range(80, 360)}`}
          />
        );
      })}
    </g>,
  ];
}

/** Scattered dots and small diamonds of varying size, like dust or sparks. */
function particles(r: Rng, density: number): ReactNode[] {
  const count = Math.round(40 * density);
  return Array.from({ length: count }, (_, index) => {
    const x = r.range(0, W);
    const y = r.range(0, H);
    const size = r.range(0.8, 3.2);
    return r.range(0, 1) < 0.7 ? (
      <circle
        key={`p${index}`}
        className={`${r.pick(tones)} ${styles.bgDot}`}
        cx={x}
        cy={y}
        r={size}
      />
    ) : (
      <path
        key={`p${index}`}
        className={`${r.pick(tones)} ${styles.bgDot}`}
        d={`M${x} ${y - size * 2} L${x + size} ${y} L${x} ${y + size * 2} L${x - size} ${y} Z`}
      />
    );
  });
}

/** Halftone dot grid growing towards a focal point. */
function halftone(r: Rng, density: number): ReactNode[] {
  const cx = r.range(0, W);
  const cy = r.range(0, H);
  const gap = 14 / Math.sqrt(density);
  const reach = r.range(160, 300);
  const tone = r.pick(tones);
  const dots: ReactNode[] = [];
  for (let y = gap / 2; y < H; y += gap) {
    for (let x = gap / 2; x < W; x += gap) {
      const t = 1 - Math.hypot(x - cx, y - cy) / reach;
      if (t > 0.05) {
        dots.push(
          <circle
            key={`h${x}-${y}`}
            className={`${tone} ${styles.bgDot}`}
            cx={x}
            cy={y}
            r={(gap / 2.4) * t}
          />,
        );
      }
    }
  }
  return dots;
}

const motifs = [ribbons, shards, contours, streaks, particles, halftone];

/** Four-point sparkle stars; the brightest get long thin glint rays. */
function stars(r: Rng, count: number, glints: number): ReactNode[] {
  return Array.from({ length: count }, (_, index) => {
    const x = r.range(10, W - 10);
    const y = r.range(10, H - 60);
    const big = index < glints;
    const size = big ? r.range(7, 12) : r.range(2.2, 5);
    return (
      <g
        key={`star${index}`}
        className={styles.bgStar}
        opacity={big ? r.range(0.55, 0.85) : r.range(0.25, 0.6)}
      >
        <path
          d={`M${x} ${y - size} Q${x} ${y} ${x + size} ${y} Q${x} ${y} ${x} ${y + size} Q${x} ${y} ${x - size} ${y} Q${x} ${y} ${x} ${y - size} Z`}
        />
        {big ? (
          <path
            className={styles.bgGlint}
            d={`M${x - size * 3.2} ${y} H${x + size * 3.2} M${x} ${y - size * 2.4} V${y + size * 2.4}`}
          />
        ) : null}
      </g>
    );
  });
}

/** Four-point star path centred on x, y. */
function sparkle(x: number, y: number, size: number) {
  return `M${x} ${y - size} Q${x} ${y} ${x + size} ${y} Q${x} ${y} ${x} ${y + size} Q${x} ${y} ${x - size} ${y} Q${x} ${y} ${x} ${y - size} Z`;
}

/**
 * Carbon fibre for ruby cards: a black twill weave (two crossing stripe patterns), a faint crimson
 * glow and a red light streak skimming across it, like the cockpit of a supercar.
 */
function CarbonFibre({ seed }: { seed: string }) {
  const id = useId();
  const weave = `${id}-weave`;
  const glow = `${id}-glow`;
  const streak = `${id}-streak`;
  const towA = `${id}-tow-a`;
  const towB = `${id}-tow-b`;
  const sheenFibre = `${id}-fibre-sheen`;
  const r = rng(`carbon:${seed}`);
  const streakY = r.range(170, 330);
  return (
    <g>
      <defs>
        {/* Each tow is a soft gradient, so the twill reads as woven fibre rather than tiles. */}
        <linearGradient id={towA} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1b20" />
          <stop offset="0.5" stopColor="#141418" />
          <stop offset="1" stopColor="#0e0e11" />
        </linearGradient>
        <linearGradient id={towB} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0f0f12" />
          <stop offset="0.5" stopColor="#17171b" />
          <stop offset="1" stopColor="#111114" />
        </linearGradient>
        <pattern
          id={weave}
          width={6}
          height={6}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width={3} height={3} fill={`url(#${towA})`} />
          <rect x={3} width={3} height={3} fill={`url(#${towB})`} />
          <rect y={3} width={3} height={3} fill={`url(#${towB})`} />
          <rect x={3} y={3} width={3} height={3} fill={`url(#${towA})`} />
        </pattern>
        <radialGradient id={sheenFibre} cx="0.35" cy="0.45" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity={0.05} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </radialGradient>
        <radialGradient
          id={glow}
          cx={r.range(0.55, 0.8)}
          cy={r.range(0.12, 0.3)}
          r="0.8"
        >
          <stop offset="0" stopColor="#e0102f" stopOpacity={0.32} />
          <stop offset="0.45" stopColor="#8a0a1c" stopOpacity={0.12} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={streak} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff2a44" stopOpacity={0} />
          <stop offset="0.5" stopColor="#ff2a44" stopOpacity={0.5} />
          <stop offset="1" stopColor="#ff2a44" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${weave})`} />
      <rect width={W} height={H} fill={`url(#${sheenFibre})`} />
      <rect width={W} height={H} fill={`url(#${glow})`} />
      {/* A red light streak skimming across the weave. */}
      <g transform={`rotate(${r.range(-24, -14)} ${W / 2} ${streakY})`}>
        <rect
          x={-80}
          y={streakY - 1}
          width={W + 160}
          height={2}
          fill={`url(#${streak})`}
        />
        <rect
          x={-80}
          y={streakY - 16}
          width={W + 160}
          height={32}
          fill={`url(#${streak})`}
          opacity={0.18}
        />
      </g>
    </g>
  );
}

/**
 * World champion background: warm marble with grey and gold veins (seeded turbulence, so every
 * champion's slab differs) and darkened edges; the UCI rainbow as a thick, waving sash across the chest
 * with folds, gold trim and a shadow; a golden halo with soft rays behind the head; twinkling gold sparkles and a light sweep on top.
 */
function ChampionMarble({ seed }: { seed: string }) {
  const id = useId();
  const grey = `${id}-grey`;
  const gold = `${id}-gold`;
  const folds = `${id}-folds`;
  const shade = `${id}-shade`;
  const vignette = `${id}-vignette`;
  const halo = `${id}-halo`;
  const glory = `${id}-glory`;
  const shine = `${id}-shine`;
  const sheen = `${id}-sheen`;
  const r = rng(`champion:${seed}`);
  const noiseSeed = r.int(1, 9999);
  const angle = r.range(-40, 40);
  const tilt = r.range(-14, -7);
  const wave = r.range(10, 18);
  const stripe = 11;
  const sashY = 214;
  const sash = (y: number) =>
    `M-60 ${y + wave} C80 ${y - wave} 160 ${y + wave * 1.4} 240 ${y} S380 ${y - wave} ${W + 60} ${y + wave * 0.6}`;
  const middle = sashY + (stripe * RAINBOW.length) / 2;
  const veins = (filter: string, className: string) => (
    <g transform={`rotate(${angle} ${W / 2} ${H / 2})`}>
      <rect
        className={className}
        x={-W}
        y={-H / 2}
        width={W * 3}
        height={H * 2}
        filter={`url(#${filter})`}
      />
    </g>
  );
  /* Turbulence is darkest where the noise crosses zero: turning that into alpha gives thin veins. */
  const veinFilter = (filterId: string, frequency: string, offset: number) => (
    <filter id={filterId} x="0" y="0" width="100%" height="100%">
      <feTurbulence
        type="turbulence"
        baseFrequency={frequency}
        numOctaves={4}
        seed={noiseSeed + offset}
      />
      <feColorMatrix
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1"
      />
      <feComponentTransfer>
        <feFuncA type="gamma" exponent={3} amplitude={1} offset={0} />
      </feComponentTransfer>
      <feComposite in="SourceGraphic" operator="in" />
    </filter>
  );
  const sparkles = Array.from({ length: 22 }, (_, index) => {
    const size = index < 5 ? r.range(6, 10) : r.range(2, 4.5);
    return (
      <path
        key={index}
        className={styles.bgSparkle}
        style={{ animationDelay: `${r.range(0, 4).toFixed(2)}s` }}
        d={sparkle(r.range(12, W - 12), r.range(12, H - 70), size)}
      />
    );
  });

  return (
    <svg
      className={styles.topo}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {veinFilter(grey, "0.004 0.013", 0)}
        {veinFilter(gold, "0.007 0.02", 17)}
        <filter id={shade} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation={7} />
        </filter>
        <filter id={shine} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={1.6} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={halo} cx="0.66" cy="0.24" r="0.5">
          <stop offset="0" stopColor="#ffe08a" stopOpacity={0.85} />
          <stop offset="0.45" stopColor="#f3c14a" stopOpacity={0.35} />
          <stop offset="1" stopColor="#f3c14a" stopOpacity={0} />
        </radialGradient>
        <filter id={glory} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={3} />
        </filter>
        <radialGradient id={vignette} cx="0.5" cy="0.4" r="0.75">
          <stop offset="0.45" stopColor="#3a2a10" stopOpacity={0} />
          <stop offset="1" stopColor="#2a1d08" stopOpacity={0.55} />
        </radialGradient>
        {/* Fabric folds across the sash: alternating light and shadow. */}
        <linearGradient id={folds} x1="0" y1="0" x2="1" y2="0">
          {[0, 0.12, 0.26, 0.38, 0.52, 0.64, 0.8, 0.92, 1].map(
            (offset, index) => (
              <stop
                key={offset}
                offset={offset}
                stopColor={index % 2 ? "#fff" : "#000"}
                stopOpacity={index % 2 ? 0.32 : 0.34}
              />
            ),
          )}
        </linearGradient>
        <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff6d8" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff6d8" stopOpacity={0.65} />
          <stop offset="1" stopColor="#fff6d8" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect className={styles.bgMarble} width={W} height={H} />
      {veins(grey, styles.bgVeinGrey)}
      {veins(gold, styles.bgVeinGold)}
      <rect width={W} height={H} fill={`url(#${vignette})`} />
      {/* Golden glory behind the rider's head: a halo and soft rays. */}
      <g
        className={styles.bgGlory}
        filter={`url(#${glory})`}
        transform={`translate(${W * 0.66} ${H * 0.24})`}
      >
        {Array.from({ length: 16 }, (_, index) => (
          <path
            key={index}
            transform={`rotate(${index * 22.5 + 6})`}
            d="M-7 0 L0 -330 L7 0 Z"
          />
        ))}
      </g>
      <rect width={W} height={H} fill={`url(#${halo})`} />

      <g transform={`rotate(${tilt} ${W / 2} ${middle})`}>
        <path
          d={sash(middle + 10)}
          fill="none"
          stroke="#1a1206"
          strokeOpacity={0.55}
          strokeWidth={stripe * RAINBOW.length + 6}
          filter={`url(#${shade})`}
        />
        {RAINBOW.map((color, index) => (
          <path
            key={color}
            d={sash(sashY + stripe * index + stripe / 2)}
            fill="none"
            stroke={color}
            strokeWidth={stripe + 0.6}
          />
        ))}
        <path
          d={sash(middle)}
          fill="none"
          stroke={`url(#${folds})`}
          strokeWidth={stripe * RAINBOW.length}
        />
        <g filter={`url(#${shine})`}>
          {[sashY - 1.5, sashY + stripe * RAINBOW.length + 1.5].map((y) => (
            <path key={y} className={styles.bgTrim} d={sash(y)} />
          ))}
        </g>
      </g>

      <g filter={`url(#${shine})`}>{sparkles}</g>
      <g transform={`rotate(-24 ${W / 2} ${H / 2})`} opacity={0.5}>
        <rect
          className={styles.bgSheen}
          x={-140}
          y={-200}
          width={140}
          height={H + 400}
          fill={`url(#${sheen})`}
        />
      </g>
    </svg>
  );
}

/**
 * The World Cup champion's sash across the chest, as the season title's: an even violet band with
 * fabric folds, a thin dark line and gold piping along both edges, and a soft shadow under it. The
 * rider id seeds its tilt and wave.
 */
function CupSash({ seed }: { seed: string }) {
  const id = useId();
  const folds = `${id}-folds`;
  const shade = `${id}-shade`;
  const shine = `${id}-shine`;
  const r = rng(`cup:${seed}`);
  const tilt = r.range(-14, -7);
  const wave = r.range(10, 18);
  const width = 52;
  const middle = 240;
  const sash = (y: number) =>
    `M-60 ${y + wave} C80 ${y - wave} 160 ${y + wave * 1.4} 240 ${y} S380 ${y - wave} ${W + 60} ${y + wave * 0.6}`;
  return (
    <g transform={`rotate(${tilt} ${W / 2} ${middle})`}>
      <defs>
        <filter id={shade} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation={7} />
        </filter>
        <filter id={shine} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={1.6} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={folds} x1="0" y1="0" x2="1" y2="0">
          {[0, 0.12, 0.26, 0.38, 0.52, 0.64, 0.8, 0.92, 1].map(
            (offset, index) => (
              <stop
                key={offset}
                offset={offset}
                stopColor={index % 2 ? "#fff" : "#000"}
                stopOpacity={index % 2 ? 0.16 : 0.24}
              />
            ),
          )}
        </linearGradient>
      </defs>
      <path
        d={sash(middle + 10)}
        fill="none"
        stroke="#0d0518"
        strokeOpacity={0.6}
        strokeWidth={width + 10}
        filter={`url(#${shade})`}
      />
      <path
        className={styles.bgCupBand}
        d={sash(middle)}
        fill="none"
        strokeWidth={width}
      />
      <path
        d={sash(middle)}
        fill="none"
        stroke={`url(#${folds})`}
        strokeWidth={width}
      />
      {[-1, 1].map((side) => (
        <path
          key={side}
          d={sash(middle + side * (width / 2 - 4))}
          fill="none"
          stroke="#2a1046"
          strokeWidth={1.6}
        />
      ))}
      <g filter={`url(#${shine})`}>
        {[-1, 1].map((side) => (
          <path
            key={side}
            className={styles.bgTrim}
            d={sash(middle + side * (width / 2 - 1))}
          />
        ))}
      </g>
    </g>
  );
}

/**
 * Card background filling the whole card, blurred so it blends into the metal. It gets progressively more
 * spectacular with the overall rating (`backgroundIntensity`): more colour blobs, more layered motifs
 * (ribbons, shards, contours, streaks, particles, halftone) at higher density, then sparkle stars with
 * glints and a slow sweeping sheen. Legend cards add blurred aurora bands and extra stars, and so does
 * the World Cup champion's card, with a violet sash trimmed in gold (`CupSash`); the world champion
 * gets `ChampionMarble` instead. The tier sets the colours; the rider id seeds a PRNG that picks the
 * motifs and places everything, so each rider has their own pattern and always the same one.
 */
export function RiderCardTopo(props: {
  tier: Tier;
  seed: string;
  overall?: number | null | undefined;
}) {
  return props.tier === "champion" ? (
    <ChampionMarble seed={props.seed} />
  ) : (
    <TierBackground {...props} />
  );
}

function TierBackground({
  tier,
  seed,
  overall,
}: {
  tier: Tier;
  seed: string;
  overall?: number | null | undefined;
}) {
  const id = useId();
  const blur = `${id}-blur`;
  const soft = `${id}-soft`;
  const star = `${id}-star`;
  const sheen = `${id}-sheen`;
  const glow = `${id}-glow`;
  const r = rng(`${tier}:${seed}`);
  const t = backgroundIntensity(overall);
  const blobCount = Math.round(3 + 4 * t);
  const motifCount = Math.round(2 + 3 * t);
  const density = 1 + 1.2 * t;
  const legend = tier === "legend" || tier === "cup";
  const starCount =
    (t > 0.45 ? Math.round(((t - 0.45) / 0.55) * 26) : 0) + (legend ? 16 : 0);
  const glintCount = t > 0.8 ? Math.round(((t - 0.8) / 0.2) * 4) : 0;

  const blobs = Array.from({ length: blobCount }, (_, index) => (
    <ellipse
      key={index}
      className={r.pick(tones)}
      cx={r.range(0, W)}
      cy={r.range(0, H)}
      rx={r.range(90, 190)}
      ry={r.range(70, 170)}
      opacity={r.range(0.35, 0.7)}
    />
  ));
  // Seeded shuffle, then the first few distinct motifs.
  const order = motifs
    .map((motif) => ({ motif, key: r.range(0, 1) }))
    .sort((a, b) => a.key - b.key);
  const chosen = order.slice(0, motifCount).map(({ motif }) => motif);
  const sheenAngle = r.range(-35, -15);

  return (
    <svg
      className={styles.topo}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <filter id={blur} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={40} />
        </filter>
        <filter id={soft} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation={3.5} />
        </filter>
        <filter id={star} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={0.7} />
        </filter>
        <filter id={glow} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={14} />
        </filter>
        <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={0.5} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
      </defs>
      {tier === "ruby" ? <CarbonFibre seed={seed} /> : null}
      <g filter={`url(#${blur})`} className={styles.bgBlobs}>
        {blobs}
      </g>
      <g
        filter={`url(#${soft})`}
        className={styles.bgMotif}
        opacity={0.4 + 0.3 * t}
      >
        {chosen.flatMap((motif) => motif(r, density))}
      </g>
      {legend ? (
        <g filter={`url(#${glow})`} className={styles.bgAurora}>
          {Array.from({ length: 3 }, (_, index) => {
            const y = r.range(60, H - 140);
            return (
              <path
                key={index}
                className={r.pick(tones)}
                strokeWidth={r.range(26, 48)}
                d={`M-40 ${y} C${r.range(60, 160)} ${y + r.range(-160, 160)} ${r.range(240, 340)} ${y + r.range(-160, 160)} ${W + 40} ${y + r.range(-90, 90)}`}
              />
            );
          })}
        </g>
      ) : null}
      {tier === "cup" ? <CupSash seed={seed} /> : null}
      {starCount ? (
        <g filter={`url(#${star})`}>{stars(r, starCount, glintCount)}</g>
      ) : null}
      {t > 0.3 ? (
        <g
          transform={`rotate(${sheenAngle} ${W / 2} ${H / 2})`}
          opacity={(t - 0.3) * 0.35}
        >
          <rect
            className={styles.bgSheen}
            x={-140}
            y={-200}
            width={140}
            height={H + 400}
            fill={`url(#${sheen})`}
          />
        </g>
      ) : null}
    </svg>
  );
}

import { useId } from "react";
import { RAINBOW } from "./rider-card-rainbow";
import styles from "./rider-card.module.css";

type Tier = "champion" | "cup" | "legend" | "ruby" | "sapphire";

/** Card size in frame units; the card itself is rendered at this size in px. */
export const CARD_WIDTH = 400;
export const CARD_HEIGHT = 590;

const W = CARD_WIDTH;
const H = CARD_HEIGHT;
/** Radius of the concave notches cut into the top corners. */
const NOTCH = 24;
/** How far ornaments may reach outside the card, in card units. */
const OUT = 90;

/**
 * Card outline: concave notches in the top corners, a top edge arching slightly up to the middle,
 * straight sides and a bottom that tapers into a soft point.
 */
const SHAPE = [
  `M0 ${NOTCH + 6}`,
  `A${NOTCH} ${NOTCH} 0 0 0 ${NOTCH} 6`,
  `Q${W / 2} -6 ${W - NOTCH} 6`,
  `A${NOTCH} ${NOTCH} 0 0 0 ${W} ${NOTCH + 6}`,
  `V${H - 84}`,
  `C${W} ${H - 46} ${W / 2 + 70} ${H - 22} ${W / 2} ${H}`,
  `C${W / 2 - 70} ${H - 22} 0 ${H - 46} 0 ${H - 84}`,
  "Z",
].join(" ");

/** The outline shrunk towards the centre by `inset` units, for inner bands and engraved lines. */
function insetTransform(inset: number) {
  return `translate(${W / 2} ${H / 2}) scale(${(W - inset * 2) / W} ${(H - inset * 2) / H}) translate(${-W / 2} ${-H / 2})`;
}

/** Lace: small scallops facing inward with a pin dot in each, along x from `from` to `to`. */
function Lace({
  from,
  to,
  transform,
}: {
  from: number;
  to: number;
  transform: string;
}) {
  const size = 4.5;
  const count = Math.floor((to - from) / (size * 2));
  const start = from + (to - from - count * size * 2) / 2;
  let scallops = `M${start} 0`;
  const dots: number[] = [];
  for (let index = 0; index < count; index++) {
    scallops += ` a${size} ${size} 0 0 0 ${size * 2} 0`;
    dots.push(start + size + index * size * 2);
  }
  return (
    <g transform={transform} opacity={0.8}>
      <path d={scallops} />
      {dots.map((x) => (
        <circle
          key={x}
          className={styles.frameFill}
          cx={x}
          cy={size * 0.45}
          r={0.7}
        />
      ))}
    </g>
  );
}

function Jewel({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(45) scale(${size})`}>
      <rect className={styles.framePlate} x={-4} y={-4} width={8} height={8} />
      <rect className={styles.frameFill} x={-2} y={-2} width={4} height={4} />
    </g>
  );
}

/** Minimal top-left corner (mirrored for top-right): an engraved arc along the notch and a jewel on it. */
function Notch({ legend }: { legend: boolean }) {
  const r = NOTCH + 8;
  const mid = (NOTCH + 4) * Math.SQRT1_2;
  return (
    <g>
      <path d={`M0 ${r + 6} A${r} ${r} 0 0 0 ${r} 6`} opacity={0.7} />
      {legend ? (
        <path
          d={`M0 ${r + 14} A${r + 8} ${r + 8} 0 0 0 ${r + 8} 6`}
          opacity={0.45}
        />
      ) : null}
      <Jewel x={mid} y={6 + mid} size={legend ? 0.9 : 0.7} />
    </g>
  );
}

/** Small symmetric scroll pointing up from the origin, for the middle of an edge. */
function Flourish({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <path
        className={styles.frameBold}
        d="M-24 0 C-16 0 -11 -5 -5 -5 C-2 -5 -1 -3 -3 -2 M24 0 C16 0 11 -5 5 -5 C2 -5 1 -3 3 -2"
      />
      <path className={styles.framePlate} d="M0 -2 L3 -6 L0 -10 L-3 -6 Z" />
    </g>
  );
}

/** Swept scroll wings fanning out from the top centre along the edge; `span` is the half width. */
function Wings({ span, half = false }: { span: number; half?: boolean }) {
  const feathers = [0, 1, 2].map((k) => {
    const L = span * (1 - k * 0.24);
    return `M-6 ${-3 - k * 4} C${-L * 0.3} ${-(14 + k * 9)} ${-L * 0.7} ${-(12 + k * 7)} ${-L} ${-(2 + k * 4)}`;
  });
  const curl = `M${-span} -2 c-6 0 -9 -4 -7 -8 c1.5 -3 6 -2.5 5.5 0.5`;
  const left = (
    <>
      <path className={styles.frameBold} d={feathers[0]} />
      <path d={feathers[1]} />
      <path d={feathers[2]} opacity={0.7} />
      <path d={curl} />
      <circle className={styles.frameFill} cx={-span * 0.55} cy={-20} r={1.4} />
    </>
  );
  return (
    <g>
      {left}
      {half ? null : <g transform="scale(-1 1)">{left}</g>}
    </g>
  );
}

/** Wings along both tapered bottom edges, curving outward from the bottom point. */
function BottomWings({ span }: { span: number }) {
  const side = (
    <g transform={`translate(${W / 2} ${H - 3}) rotate(17) scale(1 -1)`}>
      <Wings span={span} half />
    </g>
  );
  return (
    <g>
      {side}
      <g transform={`translate(${W} 0) scale(-1 1)`}>{side}</g>
    </g>
  );
}

/** Teardrop jewel hanging from the bottom point. */
function Pendant() {
  return (
    <g transform={`translate(${W / 2} ${H + 6})`}>
      <circle className={styles.frameFill} cx={0} cy={-2} r={1.8} />
      <path
        className={styles.framePlate}
        d="M0 2 C-8 12 -8 21 0 27 C8 21 8 12 0 2 Z"
      />
      <path
        className={styles.frameFill}
        d="M0 8 C-4 14 -4 19 0 22 C4 19 4 14 0 8 Z"
      />
    </g>
  );
}

/** Crown style: a king's crown for men, a queen's diadem for women. */
export type CrownStyle = "king" | "queen";

/** Sapphire crest: wings around a cut jewel (men) or a pearl-topped teardrop (women). */
function Crest({ queen }: { queen: boolean }) {
  return (
    <g transform={`translate(${W / 2} 0)`}>
      <Wings span={78} />
      {queen ? (
        <>
          <path
            className={styles.framePlate}
            d="M0 -24 Q11 -12 0 4 Q-11 -12 0 -24 Z"
          />
          <path
            className={styles.frameFill}
            d="M0 -16 Q5 -9 0 -2 Q-5 -9 0 -16 Z"
          />
          <circle className={styles.frameFill} cx={0} cy={-28} r={2.6} />
        </>
      ) : (
        <>
          <path
            className={styles.framePlate}
            d="M0 -26 L12 -12 L0 4 L-12 -12 Z"
          />
          <path
            className={styles.frameFill}
            d="M0 -19 L6 -12 L0 -3 L-6 -12 Z"
          />
        </>
      )}
    </g>
  );
}

/**
 * King's crown: a band with spiked points, two arches meeting under an orb and cross, and jewels.
 * Drawn around (0, 0); callers scale and place it.
 */
function KingCrown({ gems }: { gems?: readonly string[] | undefined }) {
  return (
    <>
      <path
        className={styles.framePlate}
        d="M-31 8 L-31 0 L-35 -20 L-22 -10 L-14 -24 L-6 -12 L0 -27 L6 -12 L14 -24 L22 -10 L35 -20 L31 0 L31 8 Z"
      />
      <path className={styles.frameFill} d="M-31 8 L-31 1 H31 L31 8 Z" />
      {/* Arches over the cap, meeting under the orb. */}
      <path d="M-26 -1 Q-24 -30 0 -33 Q24 -30 26 -1" />
      <path d="M-12 -2 Q-10 -26 0 -33 Q10 -26 12 -2" />
      <circle className={styles.framePlate} cx={0} cy={-37} r={4} />
      <path
        className={styles.frameFill}
        d="M-1.2 -50 H1.2 V-46.5 H4.5 V-44.2 H1.2 V-41 H-1.2 V-44.2 H-4.5 V-46.5 H-1.2 Z"
      />
      <circle className={styles.frameFill} cx={-35} cy={-22} r={2.2} />
      <circle className={styles.frameFill} cx={-14} cy={-26} r={2} />
      <circle className={styles.frameFill} cx={14} cy={-26} r={2} />
      <circle className={styles.frameFill} cx={35} cy={-22} r={2.2} />
      <path className={styles.frameFill} d="M0 -14 L4 -9 L0 -4 L-4 -9 Z" />
      <BandGems gems={gems} />
    </>
  );
}

/**
 * Queen's diadem: a low, curved front with flowing filigree peaks, pearls on the tips and a teardrop
 * jewel hanging in the middle. Drawn around (0, 0); callers scale and place it.
 */
function QueenDiadem({ gems }: { gems?: readonly string[] | undefined }) {
  const pearls: Array<[number, number, number]> = [
    [-30, -9, 1.8],
    [-20, -17, 2.1],
    [-10, -22, 2.3],
    [0, -37, 3.2],
    [10, -22, 2.3],
    [20, -17, 2.1],
    [30, -9, 1.8],
  ];
  return (
    <>
      <path
        className={styles.framePlate}
        d="M-34 8 Q-33 -4 -27 -7 Q-24 -15 -18 -14 Q-14 -21 -8 -19 Q-4 -24 0 -33 Q4 -24 8 -19 Q14 -21 18 -14 Q24 -15 27 -7 Q33 -4 34 8 Q0 2 -34 8 Z"
      />
      {/* Filigree scrolls inside the diadem. */}
      <path d="M-27 2 Q-24 -9 -16 -8 Q-10 -7 -9 -13 Q-4 -12 0 -24 Q4 -12 9 -13 Q10 -7 16 -8 Q24 -9 27 2" />
      <path d="M-18 3 Q-14 -3 -8 -2 M18 3 Q14 -3 8 -2" />
      {pearls.map(([x, y, r]) => (
        <circle key={x} className={styles.frameFill} cx={x} cy={y} r={r} />
      ))}
      <path className={styles.frameFill} d="M0 -16 Q5 -8 0 -2 Q-5 -8 0 -16 Z" />
      <BandGems gems={gems} />
    </>
  );
}

/** Jewels set into the crown band: rainbow gems for the champion, two small jewels otherwise. */
function BandGems({ gems }: { gems?: readonly string[] | undefined }) {
  return gems ? (
    gems.map((color, index) => (
      <circle
        key={color}
        className={styles.frameGem}
        style={{ fill: color }}
        cx={-16 + index * 8}
        cy={4.6}
        r={2.1}
      />
    ))
  ) : (
    <>
      <circle className={styles.frameFill} cx={-15} cy={4.5} r={1.3} />
      <circle className={styles.frameFill} cx={15} cy={4.5} r={1.3} />
    </>
  );
}

/** Ruby crest: a king's crown or a queen's diadem over wings. */
function Tiara({ queen }: { queen: boolean }) {
  return (
    <g transform={`translate(${W / 2} 0)`}>
      <Wings span={110} />
      <g transform="translate(0 -4) scale(1.15)">
        {queen ? <QueenDiadem /> : <KingCrown />}
      </g>
    </g>
  );
}

/** Legend crest: a large jewelled king's crown or queen's diadem over wide wings. */
function Crown({
  queen,
  rainbow = false,
}: {
  queen: boolean;
  rainbow?: boolean;
}) {
  const gems = rainbow ? RAINBOW : undefined;
  return (
    <g transform={`translate(${W / 2} 1)`}>
      <Wings span={165} />
      <g transform="translate(0 -12) scale(1.45)">
        {queen ? <QueenDiadem gems={gems} /> : <KingCrown gems={gems} />}
      </g>
    </g>
  );
}

function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/** Laurel branch growing up from the origin along -y, leaves alternating on both sides. */
function LaurelBranch({
  length,
  leaf,
  bend,
}: {
  length: number;
  leaf: number;
  bend: number;
}) {
  const stem = `M0 0 C${-bend} ${-length * 0.35} ${-bend} ${-length * 0.7} 0 ${-length}`;
  const count = Math.round(length / 17);
  const leaves = Array.from({ length: count }, (_, index) => {
    const t = (index + 0.6) / (count + 0.6);
    const y = -length * t;
    const x = -bend * 3 * t * (1 - t) * 0.75;
    const side = index % 2 ? 1 : -1;
    const size = leaf * (1 - t * 0.35);
    return (
      <g
        key={index}
        transform={`translate(${x + side * size * 0.75} ${y + 3}) rotate(${side * 38})`}
      >
        <ellipse className={styles.frameFill} rx={size * 0.42} ry={size} />
        <path d={`M0 ${size * 0.8} V${-size * 0.8}`} opacity={0.6} />
      </g>
    );
  });
  return (
    <g>
      <path className={styles.frameBold} d={stem} />
      {leaves}
      <circle className={styles.frameFill} cx={0} cy={-length - 5} r={3} />
    </g>
  );
}

/**
 * Champion sides: a double laurel (a long outer branch and a shorter inner one) with a gold glow on
 * each side edge, a bow knot where the branches meet, and a column of rainbow jewels in gold settings.
 */
function SideLaurels({ glow }: { glow: string }) {
  const base = H / 2 + 150;
  const side = (
    <>
      <g filter={`url(#${glow})`}>
        <g transform={`translate(-14 ${base})`}>
          <LaurelBranch length={300} leaf={10} bend={34} />
        </g>
        <g transform={`translate(-4 ${base}) rotate(8)`}>
          <LaurelBranch length={190} leaf={7} bend={-16} />
        </g>
      </g>
      <g transform={`translate(-9 ${base + 6})`}>
        <path
          className={styles.framePlate}
          d="M0 0 C-14 -10 -18 6 -6 6 Z M0 0 C14 -10 18 6 6 6 Z"
        />
        <path className={styles.frameBold} d="M-3 4 L-10 22 M3 4 L8 24" />
        <circle className={styles.frameFill} r={3} />
      </g>
      {RAINBOW.map((color, index) => {
        const y = H / 2 - 92 + index * 30;
        return (
          <g key={color} transform={`translate(0 ${y}) rotate(45)`}>
            <rect
              className={styles.framePlate}
              x={-6.5}
              y={-6.5}
              width={13}
              height={13}
            />
            <rect
              className={styles.frameGem}
              style={{ fill: color }}
              x={-3.8}
              y={-3.8}
              width={7.6}
              height={7.6}
            />
          </g>
        );
      })}
    </>
  );
  return (
    <g>
      {side}
      <g transform={`translate(${W} 0) scale(-1 1)`}>{side}</g>
    </g>
  );
}

/** Vertical rainbow pinstripes along the inside of both side edges, like jersey cuffs. */
function SideRainbow() {
  const stripes = (
    <g>
      {RAINBOW.map((color, index) => (
        <path
          key={color}
          className={styles.frameStripe}
          style={{ stroke: color, strokeWidth: 1.8 }}
          d={`M${16 + index * 1.8} 120 V${H - 150}`}
        />
      ))}
    </g>
  );
  return (
    <g>
      {stripes}
      <g transform={`translate(${W} 0) scale(-1 1)`}>{stripes}</g>
    </g>
  );
}

/** Rainbow ribbon just under the arched top edge, beneath the crown. */
function TopRainbow() {
  const half = 118;
  return (
    <g>
      {RAINBOW.map((color, index) => {
        const y = 4 + index * 2.6;
        return (
          <path
            key={color}
            className={styles.frameStripe}
            style={{ stroke: color }}
            d={`M${W / 2 - half} ${y + 3.5} Q${W / 2} ${y - 4} ${W / 2 + half} ${y + 3.5}`}
          />
        );
      })}
    </g>
  );
}

/** Rainbow chevron above the bottom point, following the tapered edges. */
function BottomRainbow() {
  return (
    <g>
      {RAINBOW.map((color, index) => {
        const y = H - 12 - index * 2.6;
        return (
          <path
            key={color}
            className={styles.frameStripe}
            style={{ stroke: color }}
            d={`M${W / 2 - 78} ${y - 24} L${W / 2} ${y} L${W / 2 + 78} ${y - 24}`}
          />
        );
      })}
    </g>
  );
}

/** Scroll wings fanning out from the middle of each side edge. */
function SideWings() {
  return (
    <g>
      <g transform={`translate(0 ${H / 2 - 20}) rotate(-90)`}>
        <Wings span={64} />
      </g>
      <g transform={`translate(${W} ${H / 2 - 20}) rotate(90)`}>
        <Wings span={64} />
      </g>
    </g>
  );
}

/**
 * Frame for the shaped rider card, drawn along the card outline. It also defines the clip path
 * (`clipId`, object bounding box units) that cuts the card into that shape. Every tier has an outline,
 * an engraved inner line, arcs with jewels in the top notches, a jewel on the bottom point and a large
 * crest on the top edge; the crest and the rest grow with the tier:
 * - sapphire: winged jewel crest and flourishes on the sides;
 * Crests follow `crown`: a king's crown (spikes, arches, orb and cross) for men, a queen's diadem
 * (curved filigree peaks, pearls, teardrop jewel) for women.
 * - ruby: crown or diadem over wider wings, a second outline, lace along the sides and wings along the bottom edges;
 * - legend: large crown over the widest wings, an outer halo line, a third engraved line, double
 *   notch arcs, scroll wings and jewels on the sides, wide bottom wings, a bottom flourish and a
 *   teardrop pendant;
 * - champion (current world champion): everything from legend in gold with glowing double laurels, a bow
 *   knot and a column of rainbow jewels on each side instead of the side wings, rainbow pinstripes
 *   inside the side edges, rainbow gems on the crown, UCI rainbow ribbons under the crown and above the bottom point,
 *   and a slow shine moving through the gold.
 * - cup (current World Cup overall champion): everything from legend, the metal in gold over the
 *   violet card.
 */
export function RiderCardFrame({
  tier,
  clipId,
  crown = "king",
}: {
  tier: Tier;
  clipId: string;
  crown?: CrownStyle | undefined;
}) {
  const queen = crown === "queen";
  const id = useId();
  const metal = `${id}-metal`;
  const glow = `${id}-glow`;
  const ruby = tier === "ruby";
  const champion = tier === "champion";
  // The World Cup champion's card has every legend ornament, in gold (`--frame-*` in the CSS).
  const legend = tier === "legend" || tier === "cup" || champion;
  const mirror = `translate(${W} 0) scale(-1 1)`;

  return (
    <svg
      className={styles.frame}
      data-tier={tier}
      viewBox={`${-OUT} ${-OUT} ${W + OUT * 2} ${H + OUT * 2}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ ["--frame-metal" as string]: `url("#${metal}")` }}
    >
      <defs>
        <filter id={glow} x="-60%" y="-20%" width="220%" height="140%">
          <feGaussianBlur stdDeviation={2.2} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient
          id={metal}
          x1="0"
          y1="0"
          x2="1"
          y2="1"
          spreadMethod="reflect"
        >
          {champion && !reducedMotion() ? (
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              values="-0.5 -0.5; 0.5 0.5; -0.5 -0.5"
              dur="8s"
              repeatCount="indefinite"
            />
          ) : null}
          <stop
            offset="0"
            style={{ stopColor: "var(--frame-light, var(--accent-light))" }}
          />
          <stop
            offset="0.25"
            style={{ stopColor: "var(--frame, var(--accent))" }}
          />
          <stop
            offset="0.5"
            style={{ stopColor: "var(--frame-deep, var(--accent-deep))" }}
          />
          <stop
            offset="0.75"
            style={{ stopColor: "var(--frame, var(--accent))" }}
          />
          <stop
            offset="1"
            style={{ stopColor: "var(--frame-light, var(--accent-light))" }}
          />
        </linearGradient>
        <clipPath id={clipId} clipPathUnits="objectBoundingBox">
          <path d={SHAPE} transform={`scale(${1 / W} ${1 / H})`} />
        </clipPath>
      </defs>

      <path className={styles.frameBand} d={SHAPE} />
      <path
        d={SHAPE}
        transform={insetTransform(legend ? 9 : 7)}
        opacity={0.6}
      />
      {[undefined, mirror].map((transform) => (
        <g key={transform ?? "left"} transform={transform}>
          <Notch legend={legend} />
        </g>
      ))}
      <Jewel x={W / 2} y={H - 1} size={legend ? 1.3 : ruby ? 1.1 : 0.9} />

      <Flourish transform={`translate(1 ${H / 2 - 20}) rotate(-90)`} />
      <Flourish transform={`translate(${W - 1} ${H / 2 - 20}) rotate(90)`} />

      {ruby || legend ? (
        <>
          <path d={SHAPE} transform={insetTransform(3.5)} />
          {[90, -90].map((angle) => (
            <Lace
              key={angle}
              from={110}
              to={H / 2 - 50}
              transform={
                angle > 0
                  ? `translate(${W - 9} 0) rotate(90)`
                  : "translate(9 0) rotate(90) scale(1 -1)"
              }
            />
          ))}
          {[90, -90].map((angle) => (
            <Lace
              key={angle}
              from={H / 2 + 10}
              to={H - 120}
              transform={
                angle > 0
                  ? `translate(${W - 9} 0) rotate(90)`
                  : "translate(9 0) rotate(90) scale(1 -1)"
              }
            />
          ))}
          <BottomWings span={legend ? 120 : 70} />
        </>
      ) : null}

      {legend ? (
        <>
          <path d={SHAPE} transform={insetTransform(14)} opacity={0.35} />
          <path d={SHAPE} transform={insetTransform(-7)} opacity={0.5} />
          <path d={SHAPE} transform={insetTransform(-11)} opacity={0.22} />
          {champion ? <SideLaurels glow={glow} /> : <SideWings />}
          <Flourish transform={`translate(${W / 2} ${H - 14})`} />
          {[H / 2 - 160, H / 2 - 120, H / 2 + 80, H / 2 + 120].map((y) => (
            <g key={y}>
              <Jewel x={0} y={y} size={0.8} />
              <Jewel x={W} y={y} size={0.8} />
            </g>
          ))}
          <Pendant />
        </>
      ) : null}

      {champion ? (
        <>
          <TopRainbow />
          <BottomRainbow />
          <SideRainbow />
        </>
      ) : null}
      {legend ? (
        <Crown queen={queen} rainbow={champion} />
      ) : ruby ? (
        <Tiara queen={queen} />
      ) : (
        <Crest queen={queen} />
      )}
    </svg>
  );
}

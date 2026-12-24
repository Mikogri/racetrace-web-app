/**
 * The springs of the Suspension Setup figures, in newtons, millimetres and cubic centimetres. A
 * fork-sized air spring with two chambers and gas that follows p·Vⁿ = constant; friction, the shaft
 * and seal heads are left out. It shows how the parts work, not the curve of a product.
 */
export const TRAVEL = 200;
/** Bore of the air spring, 32 mm across. */
const PISTON_AREA = Math.PI * 16 * 16;
const ATMOSPHERE = 0.1013;
const PSI = 0.006895;
/** Between slow, isothermal (1) and instant, adiabatic (1.4) compression. */
const GAS_EXPONENT = 1.3;
export const POSITIVE_VOLUME = 262;
export const TOKEN_VOLUME = 10;
export const NEGATIVE_VOLUME = { small: 25, large: 75 } as const;

export type AirSetup = {
  /** Gauge pressure of both chambers at full extension, after they have equalised. */
  psi: number;
  tokens?: number;
  negativeVolume?: number;
};

/** Volume swept by the piston, in cm³. */
const swept = (travel: number) => (PISTON_AREA * travel) / 1000;
const absolute = (psi: number) => psi * PSI + ATMOSPHERE;

/** Both chambers at a point of the travel: volumes in cm³, gauge psi, and force on the piston. */
export function airSpring(
  travel: number,
  { psi, tokens = 0, negativeVolume = NEGATIVE_VOLUME.large }: AirSetup,
) {
  const start = POSITIVE_VOLUME - tokens * TOKEN_VOLUME;
  const positiveVolume = start - swept(travel);
  const negative = negativeVolume + swept(travel);
  const positivePressure =
    absolute(psi) * (start / positiveVolume) ** GAS_EXPONENT;
  const negativePressure =
    absolute(psi) * (negativeVolume / negative) ** GAS_EXPONENT;
  return {
    positiveVolume,
    negativeVolume: negative,
    positivePsi: (positivePressure - ATMOSPHERE) / PSI,
    negativePsi: (negativePressure - ATMOSPHERE) / PSI,
    positiveForce: positivePressure * PISTON_AREA,
    negativeForce: negativePressure * PISTON_AREA,
    force: (positivePressure - negativePressure) * PISTON_AREA,
  };
}

/** A steel spring without preload: every millimetre adds the same force. */
export const coilForce = (travel: number, rate: number) => rate * travel;

/** Where a spring comes to rest under a steady load, by halving the travel. */
export function restingTravel(force: (travel: number) => number, load: number) {
  let low = 0;
  let high = TRAVEL;
  for (let step = 0; step < 40; step += 1) {
    const middle = (low + high) / 2;
    if (force(middle) < load) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/* ---------- Ramp Control ---------- */

export const RAMP_CLICKS = 16;
/** The cartridge itself takes up about one and a half tokens. */
const CARTRIDGE_VOLUME = 15;
const SECOND_CHAMBER = 28;
/** Duration of a full stroke, in seconds. */
export const STROKES = { slow: 1.2, fast: 0.1 } as const;
export type Stroke = keyof typeof STROKES;

/**
 * Force through one full stroke with a valve between the main air chamber and a second one. Slow
 * strokes give the air time to pass, so both chambers share the squeeze; in fast ones the second
 * chamber lags behind and the main one ramps up. More clicks make the valve smaller.
 */
export function rampStroke(psi: number, clicks: number, stroke: Stroke) {
  const start = POSITIVE_VOLUME - CARTRIDGE_VOLUME - SECOND_CHAMBER;
  const pressure = absolute(psi);
  const flow = 150 * 0.8 ** clicks;
  const steps = 4000;
  const dt = STROKES[stroke] / steps;
  // Amounts of air, as the volume each would fill at the starting pressure.
  let main = start;
  let second = SECOND_CHAMBER;
  const points: Array<{ travel: number; force: number }> = [];
  for (let step = 0; step <= steps; step += 1) {
    const travel = (TRAVEL * (1 - Math.cos((Math.PI * step) / steps))) / 2;
    const volume = start - swept(travel);
    const mainRatio = main / volume;
    const secondRatio = second / SECOND_CHAMBER;
    if (step % 40 === 0) {
      const negative = airSpring(travel, { psi }).negativeForce;
      points.push({
        travel,
        force: pressure * mainRatio ** GAS_EXPONENT * PISTON_AREA - negative,
      });
    }
    // Never past the point where both chambers hold the same pressure.
    const balance =
      (mainRatio - secondRatio) / (1 / volume + 1 / SECOND_CHAMBER);
    const moved = balance * (1 - Math.exp(-flow * dt));
    main -= moved;
    second += moved;
  }
  return points;
}

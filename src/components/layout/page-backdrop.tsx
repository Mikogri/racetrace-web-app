import { lazy, Suspense } from "react";
import { LightRays } from "../backgrounds/light-rays";
import styles from "./page-backdrop.module.css";

// Particle Rays stays available as an alternative backdrop: set `backdrop` to "particles" to bring
// it back. It loads on its own, so the Light Rays build does not carry it.
const ParticleRays = lazy(() =>
  import("../backgrounds/particle-rays").then((module) => ({
    default: module.ParticleRays,
  })),
);

type Backdrop = "light" | "particles";
const backdrop = "light" as Backdrop;

/** Decorative page background: neutral white light from the top that ignores the pointer, over a faint grid. */
export function PageBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      {backdrop === "particles" ? (
        <Suspense fallback={null}>
          <ParticleRays
            className={styles.light}
            color="#ffffff"
            particleColor="#d6dae0"
            intensity={0.16}
            particleCount={1600}
            particleSize={0.8}
            sparkle={0.3}
            intro={false}
            spread={1.8}
            length={1.05}
            speed={0.6}
            rippleStrength={0}
          />
        </Suspense>
      ) : (
        <LightRays
          className={styles.light}
          raysColor="#ffffff"
          lightSpread={0.85}
          rayLength={1.2}
          intensity={0.65}
          glow={0.3}
          haze={0.2}
          atmosphere={0}
          saturation={0}
          raysSpeed={0.4}
          followMouse={false}
          cursorShadow={false}
          clickPulse={false}
          opacity={0.8}
          intro={false}
        />
      )}
      <span className={styles.grid} />
    </div>
  );
}

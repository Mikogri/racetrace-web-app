import { useRef, useState } from "react";
import { ParticleRays } from "../../../components/backgrounds/particle-rays";
import { gilt, type GiltHallProps } from "./shared";
import { useScrollProgress } from "./use-scroll-progress";
import styles from "./opening.module.css";

/** One legend at a time steps into the light, so the hall can take in any number of them. */
function InTheLight({ inductees }: GiltHallProps) {
  const [turn, setTurn] = useState(0);
  const legend = inductees[turn % inductees.length];
  if (!legend) return null;
  return (
    <p
      key={turn}
      className={styles.legend}
      // The fade in and out is one animation; its end calls the next one.
      onAnimationEnd={() => setTurn(turn + 1)}
    >
      <b>{legend.name}</b>
      <span>{legend.honours}</span>
    </p>
  );
}

/** First screen: light through a skylight, on the title and on the legend standing under it. */
export function Opening({ inductees }: GiltHallProps) {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useScrollProgress(track, (progress) => {
    stage.current?.style.setProperty("--p", progress.toFixed(4));
    // For what comes up over the opening (`.niche` in the hall).
    track.current?.parentElement?.style.setProperty(
      "--opened",
      progress.toFixed(4),
    );
  });
  return (
    // Counts as the first chapter, so that its rider is in the arch before it comes up.
    <header ref={track} className={styles.opening} data-index={0}>
      {/* The section is taller than the screen, so only its first screen is the stop. */}
      <div className={styles.stop} data-stop="" />
      <div ref={stage} className={styles.stage}>
        <div className={styles.light} aria-hidden="true">
          <ParticleRays
            className={styles.rays}
            color={gilt.gold}
            particleColor={gilt.bright}
            intensity={0.55}
            spread={1.9}
            length={1.25}
            rayCount={16}
            particleCount={12000}
            speed={0.7}
            rippleStrength={0}
          />
        </div>
        <h1 id="hall-title">Hall of Fame</h1>
        <span className={styles.reflection} aria-hidden="true">
          Hall of Fame
        </span>
        <div className={styles.place}>
          <InTheLight inductees={inductees} />
        </div>
      </div>
    </header>
  );
}

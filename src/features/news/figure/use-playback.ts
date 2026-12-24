import { useEffect, useRef, useState } from "react";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where a clock starts: from the beginning, or with reduced motion where the figure is complete. */
export const settledStart = (complete: number) =>
  prefersReducedMotion() ? complete : 0;

/**
 * A figure's clock, 0–1. It runs only while the figure is on screen and stops for good once the
 * reader pauses it or moves the slider. With reduced motion it waits for the play button.
 * `swing` goes out and back with a smooth turn at each end; otherwise it starts over.
 */
export function usePlayback({
  seconds,
  swing = false,
  initial = 0,
}: {
  seconds: number;
  swing?: boolean;
  initial?: number;
}) {
  const [figure, setFigure] = useState<HTMLElement | null>(null);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const toPhase = (value: number) =>
    swing ? Math.acos(1 - 2 * value) / (2 * Math.PI) : value;
  const [phase, setPhase] = useState(() => toPhase(initial));
  const phaseRef = useRef(phase);

  useEffect(() => {
    if (!playing || !figure || typeof IntersectionObserver === "undefined")
      return;
    let frame = 0;
    let previous: number | null = null;
    const tick = (time: number) => {
      // A long gap (a hidden tab) does not make the figure jump.
      const elapsed = previous == null ? 0 : Math.min(time - previous, 60);
      previous = time;
      phaseRef.current = (phaseRef.current + elapsed / 1000 / seconds) % 1;
      setPhase(phaseRef.current);
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      previous = null;
      if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
    });
    observer.observe(figure);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [figure, playing, seconds]);

  return {
    attach: setFigure,
    playing,
    value: swing ? (1 - Math.cos(2 * Math.PI * phase)) / 2 : phase,
    toggle: () => setPlaying((current) => !current),
    seek: (value: number) => {
      setPlaying(false);
      phaseRef.current = toPhase(value);
      setPhase(phaseRef.current);
    },
  };
}

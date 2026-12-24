import { useEffect, useRef, useState } from "react";
import { findStops } from "./scroll-stops";
import styles from "./section-rail.module.css";

/**
 * Thin vertical strokes at the right edge of the hall, one for each of its sections. `sections` are
 * in their order on the page, each with the number of its stops (`useScrollStops`).
 */
export function SectionRail({
  sections,
}: {
  sections: readonly { name: string; stops: number }[];
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [stop, setStop] = useState(0);
  const starts = sections.map((_, index) =>
    sections.slice(0, index).reduce((sum, section) => sum + section.stops, 0),
  );
  const active = starts.findLastIndex((start) => start <= stop);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const hall = rail.current?.parentElement;
      if (!hall) return;
      const { stops } = findStops(hall);
      let nearest = 0;
      stops.forEach((stop, index) => {
        const best = stops[nearest]!;
        if (Math.abs(stop.y - scrollY) < Math.abs(best.y - scrollY))
          nearest = index;
      });
      setStop(nearest);
    };
    const request = () => {
      raf ||= requestAnimationFrame(measure);
    };
    request();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  const goTo = (index: number) => {
    const hall = rail.current?.parentElement;
    const stop = hall && findStops(hall).stops[index];
    if (!stop) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: stop.y, behavior: still ? "auto" : "smooth" });
  };

  return (
    <div ref={rail} className={styles.rail}>
      <nav aria-label="Sections">
        {sections.map((section, index) => (
          <button
            key={section.name}
            type="button"
            data-button-variant="primary"
            aria-label={section.name}
            aria-current={index === active ? "true" : undefined}
            onClick={() => goTo(starts[index]!)}
          />
        ))}
      </nav>
    </div>
  );
}

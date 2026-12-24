import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/bodoni-moda/400.css";
import "@fontsource/bodoni-moda/700.css";
import "@fontsource/bodoni-moda/400-italic.css";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { Outlet, useLocation, useSearchParams } from "react-router-dom";
import { routes } from "../../config/routes";
import { wantsFlight } from "./local-flight";
import styles from "./hall-of-fame.module.css";

/** How long the entrance plays before the overlay is removed. */
const ENTRANCE_MS = 2550;

/**
 * The Hall of Fame is a separate room with its own look: warm graphite with an amber accent. The
 * background is dark and still: diagonal
 * light shafts, a dot grid lit by the pointer and rails on both sides. Motion comes from the
 * visitor (pointer and scrolling), apart from a short entrance when they walk in.
 */
export default function HallOfFameLayout() {
  const location = useLocation();
  const [params] = useSearchParams();
  const [entering, setEntering] = useState(true);
  const rootRef = useRef<HTMLElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), ENTRANCE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // The rail on the left follows the scroll like an elevation scale.
  useEffect(() => {
    const html = document.documentElement;
    let raf = 0;
    const measure = () => {
      const range = html.scrollHeight - window.innerHeight;
      const progress = range > 0 ? Math.min(1, window.scrollY / range) : 0;
      rootRef.current?.style.setProperty("--hof-progress", progress.toFixed(4));
      if (counterRef.current)
        counterRef.current.textContent = String(
          Math.round(progress * 100),
        ).padStart(3, "0");
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // The hall has its own way of showing the place, so the native scrollbar is hidden.
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.hofScrollbar = "";
    return () => {
      delete html.dataset.hofScrollbar;
    };
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      rootRef.current?.style.setProperty("--hof-mx", `${clientX}px`);
      rootRef.current?.style.setProperty("--hof-my", `${clientY}px`);
    });
  };

  return (
    <main
      ref={rootRef}
      className={styles.hall}
      data-gilt={
        !wantsFlight(params) &&
        location.pathname.replace(/\/$/, "") === routes.hallOfFame
          ? ""
          : undefined
      }
      onPointerMove={handlePointerMove}
    >
      <div className={styles.backdrop} aria-hidden="true">
        <span className={styles.shafts} />
        <span className={styles.dots} />
        <span className={styles.pointerLight} />
        <span className={styles.grain} />
      </div>

      <aside className={styles.railLeft} aria-hidden="true">
        <span className={styles.railText}>
          Race Trace MTB — Hall of Fame — Est. 2026
        </span>
        <span className={styles.ruler} />
        <span ref={counterRef} className={styles.railCounter}>
          000
        </span>
      </aside>

      {entering ? (
        // The opening: on black, the title sharpens out of a blur, a thin line of light is drawn
        // from the centre, and the dark opens along it like an eyelid to reveal the room.
        <div className={styles.entrance} aria-hidden="true">
          <span className={`${styles.lid} ${styles.lidTop}`} />
          <span className={`${styles.lid} ${styles.lidBottom}`} />
          <span className={styles.entranceLine} />
          <span className={styles.entranceWord}>
            {"Hall of Fame".split("").map((char, index) => (
              <span key={index} style={{ "--i": index } as CSSProperties}>
                {char === " " ? "\u00a0" : char}
              </span>
            ))}
          </span>
        </div>
      ) : null}

      <div key={location.pathname} className={styles.room}>
        <Outlet />
      </div>
    </main>
  );
}

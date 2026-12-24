import {
  useCallback,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { useScrollProgress } from "./use-scroll-progress";

/** Height of a scene with `count` exhibits: a short scroll, about five wheel notches, for each. */
export const stepsHeight = (count: number): CSSProperties => ({
  height: `calc(var(--g-stage) + ${(count - 1) * 55}svh)`,
});

/** Starting `--d` of an exhibit's layer, before the first measurement. */
export const layerStart = (index: number, first = 0) =>
  ({ "--d": Math.max(-1, Math.min(1, first - index)) }) as CSSProperties;

const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function scrollToStep(
  track: RefObject<HTMLElement | null>,
  index: number,
  count: number,
  behavior: ScrollBehavior = isStill() ? "auto" : "smooth",
) {
  const section = track.current;
  const pinned = section?.querySelector<HTMLElement>("[data-pinned]");
  if (!section || !pinned) return;
  const start =
    section.getBoundingClientRect().top +
    window.scrollY -
    parseFloat(getComputedStyle(pinned).top);
  const range = section.offsetHeight - pinned.offsetHeight;
  window.scrollTo({
    top: start + (range * index) / (count - 1),
    behavior,
  });
}

/**
 * A pinned scene whose exhibits lie one after another along the scroll. Every element with
 * `data-layer="<index>"` gets `--d`, its distance from the present place: 0 when it is on, 1 when
 * the next one is, -1 when the previous one is. The stylesheet turns it into movement, so the
 * scene answers to every bit of scrolling. The section also needs `data-stops={count}`, which locks
 * the page onto each exhibit (`useScrollStops`). `first` is the exhibit the scene starts at.
 */
export function useScrollSteps(
  track: RefObject<HTMLElement | null>,
  count: number,
  first = 0,
) {
  const [active, setActive] = useState(first);

  useScrollProgress(track, (progress) => {
    const position = progress * (count - 1);
    setActive(Math.round(position));
    track.current
      ?.querySelectorAll<HTMLElement>("[data-layer]")
      .forEach((layer) => {
        const distance = position - Number(layer.dataset.layer);
        // Beyond the neighbours nothing is seen, so nothing has to be repainted either.
        const seen = Math.max(-1, Math.min(1, distance)).toFixed(4);
        if (layer.style.getPropertyValue("--d") !== seen)
          layer.style.setProperty("--d", seen);
      });
  });

  const goTo = useCallback(
    (index: number, behavior?: ScrollBehavior) =>
      scrollToStep(track, index, count, behavior),
    [track, count],
  );

  return { active, goTo };
}

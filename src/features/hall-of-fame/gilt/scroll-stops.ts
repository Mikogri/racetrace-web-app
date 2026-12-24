import { useEffect, type RefObject } from "react";

/** Time the page stays locked on a stop after arriving, whatever the wheel does. */
const HOLD_MS = 220;
/** Wheel events closer than this belong to one push of a trackpad and its momentum. */
const PUSH_GAP_MS = 140;
/** Stops up to this many screens apart are joined by a glide; farther ones are scrolled freely. */
const REACH = 1.3;
/** In a free stretch, a stop this close (in screens) catches the page. */
const CATCH = 0.35;
/** For touch and the scrollbar: part of the way that is enough to be taken to the next stop. */
const INTENT = 0.15;
const PAUSE_MS = 110;

type Stop = {
  y: number;
  /** Whether everything at this stop is visible, so that leaving it at once skips nothing. */
  fits: boolean;
};

/**
 * Where the page may rest, from the top. `data-stops="<count>"` marks a pinned scene with stops
 * spread evenly from its beginning to its end, `data-stop` a section that is placed under the
 * menu and `data-stop="center"` a block that is placed in the middle of the screen.
 */
export function findStops(root: HTMLElement) {
  const stops: Stop[] = [];
  let screen = window.innerHeight;
  root
    .querySelectorAll<HTMLElement>("[data-stops], [data-stop]")
    .forEach((node) => {
      const top = node.getBoundingClientRect().top + window.scrollY;
      const pinned = node.querySelector<HTMLElement>("[data-pinned]");
      if (node.dataset.stops && pinned) {
        const menu = parseFloat(getComputedStyle(pinned).top) || 0;
        const range = node.offsetHeight - pinned.offsetHeight;
        const last = Number(node.dataset.stops) - 1;
        screen = window.innerHeight - menu;
        for (let index = 0; index <= last; index++)
          stops.push({ y: top - menu + (range * index) / last, fits: true });
        return;
      }
      const menu = parseFloat(getComputedStyle(node).scrollMarginTop) || 0;
      screen = window.innerHeight - menu;
      const room = screen - node.offsetHeight;
      const centred = node.dataset.stop === "center" && room > 0;
      stops.push({ y: top - menu - (centred ? room / 2 : 0), fits: room > -8 });
    });
  const end = document.documentElement.scrollHeight - window.innerHeight;
  const sorted = stops
    // Rounded up, so that a scene ending at a stop has really ended.
    .map((stop) => ({
      ...stop,
      y: Math.min(end, Math.max(0, Math.ceil(stop.y))),
    }))
    .sort((a, b) => a.y - b.y)
    .filter(
      (stop, index, all) => index === 0 || stop.y - all[index - 1]!.y > 4,
    );
  return { stops: sorted, screen };
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/**
 * Locks the scrolling of a hall onto its stops: one push of the wheel or one key leads to the next
 * stop, exactly, and holds there for a moment. Touch and the scrollbar move freely and are taken
 * to a stop when let go. Off with `prefers-reduced-motion`.
 */
export function useScrollStops(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return undefined;
    let raf = 0;
    let timer = 0;
    let holdUntil = 0;
    let locked = false;
    let lastWheel = 0;
    let lastStrength = 0;
    let rested = window.scrollY;

    const stopGlide = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const glide = (to: number) => {
      stopGlide();
      const from = window.scrollY;
      const duration = Math.min(1000, 400 + Math.abs(to - from) * 0.5);
      const start = performance.now();
      const frame = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        window.scrollTo({
          top: from + (to - from) * ease(t),
          behavior: "instant",
        });
        if (t < 1) {
          raf = requestAnimationFrame(frame);
          return;
        }
        raf = 0;
        rested = to;
        locked = true;
        holdUntil = performance.now() + HOLD_MS;
      };
      raf = requestAnimationFrame(frame);
    };

    /** The stops around the present place, when the way between them is to be glided. */
    const around = (direction: 1 | -1) => {
      const root = rootRef.current;
      if (!root) return undefined;
      const { stops, screen } = findStops(root);
      const ordered = direction > 0 ? stops : [...stops].reverse();
      const ahead = (stop: Stop) => (stop.y - window.scrollY) * direction;
      const next = ordered.find((stop) => ahead(stop) > 3);
      if (!next) return undefined;
      const previous = ordered.filter((stop) => ahead(stop) <= 3).at(-1);
      const joined =
        previous !== undefined &&
        (direction > 0 ? previous.fits : next.fits) &&
        Math.abs(next.y - previous.y) <= REACH * screen;
      return { next, previous, joined, close: ahead(next) <= CATCH * screen };
    };

    /** Goes to the next stop; false when this stretch is scrolled freely. */
    const step = (direction: 1 | -1) => {
      const place = around(direction);
      if (!place || !(place.joined || place.close)) return false;
      glide(place.next.y);
      return true;
    };

    const onWheel = (event: WheelEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.shiftKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY)
        return;
      const now = performance.now();
      // Lines (Firefox with a mouse) count as a full notch.
      const strength = Math.abs(event.deltaY) * (event.deltaMode ? 40 : 1);
      const momentum =
        now - lastWheel < PUSH_GAP_MS &&
        strength < 80 &&
        strength <= lastStrength * 1.2;
      lastWheel = now;
      lastStrength = strength;
      if (raf || (locked && (now < holdUntil || momentum))) {
        event.preventDefault();
        return;
      }
      locked = false;
      if (step(event.deltaY > 0 ? 1 : -1)) event.preventDefault();
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey) return;
      if (event.metaKey) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      const space = event.key === " " && !target.closest("button");
      const down =
        ["ArrowDown", "PageDown"].includes(event.key) ||
        (space && !event.shiftKey);
      const up =
        ["ArrowUp", "PageUp"].includes(event.key) || (space && event.shiftKey);
      if (!down && !up) return;
      if (raf || step(down ? 1 : -1)) event.preventDefault();
    };

    // Touch, the scrollbar and links end anywhere; from there the page goes on to a stop.
    const settle = () => {
      if (raf) return;
      const y = window.scrollY;
      const direction = y >= rested ? 1 : -1;
      const place = around(direction);
      const from = place?.previous;
      if (!place || !from || Math.abs(y - from.y) <= 3 || !place.joined) {
        rested = y;
        return;
      }
      const way = Math.abs(y - from.y) / Math.abs(place.next.y - from.y);
      glide(way > INTENT ? place.next.y : from.y);
    };
    const onScroll = () => window.clearTimeout(timer);
    const onScrollEnd = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, PAUSE_MS);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", stopGlide, { passive: true });
    window.addEventListener("pointerdown", stopGlide);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scrollend", onScrollEnd);
    return () => {
      stopGlide();
      window.clearTimeout(timer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", stopGlide);
      window.removeEventListener("pointerdown", stopGlide);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scrollend", onScrollEnd);
    };
  }, [rootRef]);
}

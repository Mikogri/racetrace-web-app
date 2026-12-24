import { startTransition, useEffect, useState, type RefObject } from "react";

/** How long the rows on screen get to animate in before the rest render in idle time. */
const settleMs = 700;

const whenIdle = (callback: () => void) =>
  typeof requestIdleCallback === "function"
    ? requestIdleCallback(callback, { timeout: 1000 })
    : setTimeout(callback, 50);

const cancelIdle = (handle: number | ReturnType<typeof setTimeout>) =>
  typeof cancelIdleCallback === "function" && typeof handle === "number"
    ? cancelIdleCallback(handle)
    : clearTimeout(handle);

/**
 * Which rows of a heavy page may render yet. `container`'s children are its rows, in order. None
 * may on the first render, so the page and its skeletons show at once (router navigations run as
 * Transitions, which would otherwise hold the old page on screen until every chart had rendered,
 * even from cached data). Then, one per painted frame, the rows on screen or near it; once those
 * have had time to animate in, the rest one at a time in idle time, or sooner when scrolled near.
 * Each step is a Transition, so it can be interrupted.
 */
export function useRowReveal(
  container: RefObject<HTMLElement | null>,
  total: number,
) {
  const [ready, setReady] = useState<readonly boolean[]>(() =>
    Array.from({ length: total }, () => false),
  );
  const [near, setNear] = useState<readonly boolean[]>(() =>
    Array.from({ length: total }, () => false),
  );
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setSettled(true), settleMs);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const rows = [...(container.current?.children ?? [])].slice(0, total);
    if (typeof IntersectionObserver === "undefined" || rows.length === 0) {
      const frame = requestAnimationFrame(() =>
        setNear(Array.from({ length: total }, () => true)),
      );
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => rows.indexOf(entry.target));
        if (seen.length === 0) return;
        setNear((current) =>
          current.map((value, index) => value || seen.includes(index)),
        );
      },
      { rootMargin: "300px 0px" },
    );
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [container, total]);

  useEffect(() => {
    const reveal = (row: number) =>
      startTransition(() =>
        setReady((current) =>
          current.map((value, index) => value || index === row),
        ),
      );
    const onScreen = ready.findIndex((value, index) => !value && near[index]);
    if (onScreen >= 0) {
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const frame = requestAnimationFrame(() => {
        timeout = setTimeout(() => reveal(onScreen));
      });
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(timeout);
      };
    }
    const next = ready.indexOf(false);
    if (!settled || next < 0) return undefined;
    const handle = whenIdle(() => reveal(next));
    return () => cancelIdle(handle);
  }, [ready, near, settled]);

  return (row: number) => ready[row] ?? true;
}

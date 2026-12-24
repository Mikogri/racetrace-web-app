import { useEffect, useRef, type RefObject } from "react";

/**
 * Calls `onProgress` with how far (0–1) a tall section has been scrolled past the screen it is
 * pinned to. Runs only when the page scrolls or changes size.
 */
export function useScrollProgress(
  section: RefObject<HTMLElement | null>,
  onProgress: (progress: number) => void,
) {
  const callback = useRef(onProgress);
  useEffect(() => {
    callback.current = onProgress;
  });
  useEffect(() => {
    const node = section.current;
    if (!node) return undefined;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const pinned = node.querySelector<HTMLElement>("[data-pinned]");
      const top = pinned ? parseFloat(getComputedStyle(pinned).top) || 0 : 0;
      const box = node.getBoundingClientRect();
      const distance = box.height - (pinned?.offsetHeight ?? innerHeight);
      const progress = distance > 0 ? (top - box.top) / distance : 0;
      callback.current(Math.min(1, Math.max(0, progress)));
    };
    const request = () => {
      raf ||= requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(request);
    observer.observe(node);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, [section]);
}

import { useEffect, useRef, type CSSProperties } from "react";
import type { LedgerRow } from "../hall-of-fame-details";
import { gilt } from "./shared";
import styles from "./exhibit.module.css";

/** Height of the hill, from the top (0) to the bottom (1) of the screen, across its width. */
const hill = (x: number) =>
  0.42 + 0.42 * x + 0.024 * Math.sin(x * 11) + 0.01 * Math.sin(x * 23);

/** Distance between the printed dots, in CSS pixels. */
const DOTS = 8;

/**
 * Draws the hill once, ahead of time and in software: as live curves it would cost a dropped frame
 * just when the poster opens into it.
 */
function draw(canvas: HTMLCanvasElement, ridden: boolean) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * scale;
  canvas.height = height * scale;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen || !width) return;
  pen.scale(scale, scale);
  if (!ridden)
    for (let x = DOTS / 2; x < width; x += DOTS)
      for (let y = DOTS / 2; y < height; y += DOTS) {
        const depth = y / height - hill(x / width);
        if (depth < 0.004) continue;
        pen.fillStyle = `rgb(236 233 228 / ${Math.max(0.1, 0.95 - (x / width) * 0.25 - (y / height) * 0.62)})`;
        pen.beginPath();
        pen.arc(x, y, 1.55, 0, Math.PI * 2);
        pen.fill();
      }
  pen.beginPath();
  for (let x = 0; x <= width; x += 4) pen.lineTo(x, hill(x / width) * height);
  pen.strokeStyle = ridden ? gilt.gold : "rgb(236 233 228 / 70%)";
  pen.lineWidth = ridden ? 4 : 1;
  pen.stroke();
}

const RIDE_MS = 2200;
/** The finish of the ride, across the screen. */
const BOTTOM = 0.94;

/** Where moment `index` of `count` happens, across the screen; the last one keeps room for words. */
const momentAt = (index: number, count: number) =>
  0.05 + (0.73 * index) / (count - 1);

/**
 * The hill of the poster, now as wide as the screen, with every moment of the run in its place on
 * the slope. Once `riding`, a gold point goes down it by itself and lights the moments it passes.
 */
export function Hill({
  moments,
  riding,
}: {
  moments: readonly LedgerRow[];
  riding: boolean;
}) {
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = node.current;
    if (!root) return undefined;
    const place = (x: number) => {
      root.style.setProperty("--x", x.toFixed(4));
      root.style.setProperty("--y", hill(x).toFixed(4));
    };
    if (!riding) {
      place(0);
      return undefined;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      place(BOTTOM);
      return undefined;
    }
    const start = performance.now();
    let raf = requestAnimationFrame(function frame(now) {
      const t = Math.min(1, Math.max(0, (now - start) / RIDE_MS));
      place(BOTTOM * (1 - (1 - t) ** 2));
      if (t < 1) raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [riding]);
  useEffect(() => {
    const root = node.current;
    if (!root) return undefined;
    const observer = new ResizeObserver(() =>
      root
        .querySelectorAll("canvas")
        .forEach((canvas) => draw(canvas, "ridden" in canvas.dataset)),
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={node} className={styles.ride}>
      <div className={styles.hill} aria-hidden="true">
        <canvas />
        <canvas data-ridden="" />
        <span className={styles.point} />
      </div>
      <ol
        className={styles.moments}
        style={{ "--gaps": moments.length - 1 } as CSSProperties}
      >
        {moments.map((moment, index) => {
          const at = momentAt(index, moments.length);
          return (
            <li
              key={moment.mark}
              style={{ "--at": at, "--down": hill(at) } as CSSProperties}
            >
              <div>
                <p
                  className={styles.mark}
                  data-gold={moment.gold ? "" : undefined}
                >
                  {moment.mark}
                </p>
                <h3>{moment.title}</h3>
                {moment.note ? <p>{moment.note}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

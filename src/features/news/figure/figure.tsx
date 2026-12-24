import type { ReactNode } from "react";
import type { usePlayback } from "./use-playback";
import styles from "./figure.module.css";

export type FigureBadge = "SIMULATED" | "CALCULATED";

export function Badge({ kind }: { kind: FigureBadge }) {
  return <span className={styles.badge}>{kind}</span>;
}

/** Frame of an interactive figure. With `playback` it gets a play button and a position slider. */
export function Figure({
  title,
  caption,
  slider,
  playback,
  valueText,
  legend,
  action,
  badge,
  children,
}: {
  title: string;
  caption: string;
  slider?: string;
  playback?: ReturnType<typeof usePlayback>;
  valueText?: string;
  legend?: ReactNode;
  action?: ReactNode;
  /** Where the numbers come from, so nobody takes them for measurements. */
  badge?: FigureBadge;
  children: ReactNode;
}) {
  return (
    <figure className={styles.figure} ref={playback?.attach}>
      <div className={styles.head}>
        <div className={styles.heading}>
          <h3 className={styles.title}>{title}</h3>
          {badge ? <Badge kind={badge} /> : null}
        </div>
        {action}
      </div>
      {children}
      {playback ? (
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.play}
            onClick={playback.toggle}
            aria-label={`${playback.playing ? "Pause" : "Play"}: ${title}`}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path
                d={
                  playback.playing
                    ? "M4 3h3v10H4zM9 3h3v10H9z"
                    : "M5 3l8 5-8 5z"
                }
              />
            </svg>
          </button>
          <Slider
            label={slider ?? ""}
            min={0}
            max={100}
            value={Math.round(playback.value * 100)}
            valueText={valueText ?? ""}
            onChange={(value) => playback.seek(value / 100)}
          />
        </div>
      ) : null}
      {legend ? <ul className={styles.legend}>{legend}</ul> : null}
      <figcaption className={styles.caption}>{caption}</figcaption>
    </figure>
  );
}

export function Slider({
  label,
  min,
  max,
  step = 1,
  value,
  valueText,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  valueText: string;
  onChange: (value: number) => void;
}) {
  return (
    <>
      <label className={styles.slider}>
        <span>{label}</span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText}
          onChange={(event) => onChange(Number(event.currentTarget.value))}
        />
      </label>
      <span className={styles.value}>{valueText}</span>
    </>
  );
}

/** The figure's own controls, one slider a line. */
export function Settings({ children }: { children: ReactNode }) {
  return <div className={styles.settings}>{children}</div>;
}

export function Setting(props: Parameters<typeof Slider>[0]) {
  return (
    <div className={styles.setting}>
      <Slider {...props} />
    </div>
  );
}

export function Key({ mark, children }: { mark: string; children: ReactNode }) {
  return (
    <li>
      <span className={styles.key} data-mark={mark} aria-hidden="true" />
      {children}
    </li>
  );
}

export function Readouts({
  items,
}: {
  items: ReadonlyArray<{ label: string; value: string }>;
}) {
  return (
    <dl className={styles.readouts}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

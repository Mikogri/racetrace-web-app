import styles from "./season-insights.module.css";

/** The backdrop of a series title: chevrons across the band, 480 × 84, anchored to the right. */
export function ChevronBackdrop() {
  return (
    <svg
      className={styles.titleMotif}
      viewBox="0 0 480 84"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {Array.from({ length: 12 }, (_, index) => (
        <path key={index} d={`M${190 + index * 24} -6l34 48l-34 48`} />
      ))}
    </svg>
  );
}

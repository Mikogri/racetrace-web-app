import { useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import styles from "./tabs.module.css";

/** Where each tab set's indicator was last, by the set's label. */
const lastIndicators = new Map<string, { left: number; width: number }>();

export function Tabs({
  items,
  label,
  preserveSearch = false,
  onIntent,
}: {
  items: Array<{ label: string; to: string }>;
  label: string;
  preserveSearch?: boolean;
  onIntent?: (to: string) => void;
}) {
  const location = useLocation();
  const tabRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  // A page that renders its own tabs mounts a new copy on every navigation: it starts at the
  // last copy's place and slides to the current tab, instead of growing from the left edge.
  const [indicator, setIndicator] = useState(
    () => lastIndicators.get(label) ?? { left: 0, width: 0 },
  );
  const mounted = useRef(false);
  const activeIndex = items.findIndex(
    (item) =>
      location.pathname.replace(/\/$/, "") === item.to.replace(/\/$/, ""),
  );

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const activeTab = tabRefs.current[activeIndex];
      if (!activeTab) return;
      const next = { left: activeTab.offsetLeft, width: activeTab.offsetWidth };
      lastIndicators.set(label, next);
      setIndicator(next);
    };

    // On mount after another copy, paint the old place first (two frames), then slide.
    let frame: number | undefined;
    if (!mounted.current && lastIndicators.has(label)) {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(updateIndicator);
      });
    } else {
      updateIndicator();
    }
    mounted.current = true;
    if (typeof ResizeObserver === "undefined")
      return () => {
        if (frame !== undefined) cancelAnimationFrame(frame);
      };
    const observer = new ResizeObserver(updateIndicator);
    const tabs = tabRefs.current.filter((tab) => tab !== null);
    tabs.forEach((tab) => observer.observe(tab));
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [activeIndex, items, label]);

  return (
    <nav className={styles.tabs} aria-label={label}>
      <span
        className={styles.indicator}
        aria-hidden="true"
        style={{
          width: `${indicator.width}px`,
          transform: `translateX(${indicator.left}px)`,
        }}
      />
      {items.map((item, index) => (
        <NavLink
          ref={(element) => {
            tabRefs.current[index] = element;
          }}
          key={item.to}
          to={
            preserveSearch
              ? { pathname: item.to, search: location.search }
              : item.to
          }
          onPointerEnter={() => onIntent?.(item.to)}
          onFocus={() => onIntent?.(item.to)}
          state={location.state}
          end
          className={styles.tab}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

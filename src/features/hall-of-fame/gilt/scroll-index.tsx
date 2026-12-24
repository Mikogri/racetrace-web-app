import { useEffect, useRef } from "react";
import type { Exhibit } from "./shared";
import base from "./gilt.module.css";

/** Everyone in a scrolled scene. A name scrolls to its place; scrolling moves the mark. */
export function ScrollIndex({
  exhibits,
  active,
  onPick,
  label,
  className = "",
}: {
  exhibits: readonly Exhibit[];
  active: number;
  onPick: (index: number) => void;
  label: string;
  className?: string | undefined;
}) {
  const list = useRef<HTMLOListElement>(null);

  // On narrow screens the row is longer than the screen: keep the current name in its middle.
  useEffect(() => {
    const row = list.current;
    const item = row?.children[active];
    if (!row || !(item instanceof HTMLElement)) return;
    row.scrollTo({
      left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [active]);

  return (
    <nav aria-label={label}>
      <ol ref={list} className={`${base.index} ${className}`}>
        {exhibits.map((exhibit, index) => (
          <li key={exhibit.slug}>
            <button
              type="button"
              data-button-variant="primary"
              aria-current={index === active ? "true" : undefined}
              onClick={() => onPick(index)}
            >
              {exhibit.year ? `${exhibit.name} ${exhibit.year}` : exhibit.name}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

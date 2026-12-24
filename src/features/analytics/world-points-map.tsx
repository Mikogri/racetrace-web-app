import { useId, useRef, useState, type CSSProperties } from "react";
import { ChartTooltip, TooltipRows } from "../../components/overlays/tooltip";
import { formatCountryName } from "../../utils/countries";
import { normalizeDisplayName } from "../../utils/display-name";
import { heat, heatColor, type CountryPoints } from "./season-insights";
import styles from "./season-insights.module.css";
import { useWorldAtlas } from "./world-atlas";

type Hover = { country: CountryPoints; name: string; x: number; y: number };

/**
 * A world map shaded by championship points: the more points a country's riders scored, the
 * stronger its colour. Countries without points stay in the land colour.
 */
export function WorldPointsMap({
  countries,
}: {
  countries: readonly CountryPoints[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { atlas, failed } = useWorldAtlas();
  const [hover, setHover] = useState<Hover | null>(null);

  const byIso = new Map(
    countries
      .filter((item) => item.iso != null)
      .map((item) => [item.iso!, item]),
  );
  const max = countries[0]?.points ?? 0;
  const total = countries.reduce((sum, item) => sum + item.points, 0);

  const show = (
    country: CountryPoints,
    shapeName: string,
    target: Element,
    clientX?: number,
    clientY?: number,
  ) => {
    const container = containerRef.current;
    if (!container) return;
    const bounds = container.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const name = formatCountryName(country.code);
    setHover({
      country,
      name: name === country.code ? shapeName : name,
      x: (clientX ?? box.left + box.width / 2) - bounds.left,
      y: (clientY ?? box.top + box.height / 2) - bounds.top,
    });
  };

  if (failed)
    return <p className={styles.mapFallback}>The world map did not load.</p>;

  return (
    <div ref={containerRef} className={styles.worldMap}>
      {atlas ? (
        <svg
          viewBox={`0 0 ${atlas.width} ${atlas.height}`}
          role="img"
          aria-label="World map of championship points by country"
          onMouseLeave={() => setHover(null)}
        >
          {atlas.shapes.map((shape) => {
            const country = byIso.get(shape.id);
            const share = country ? heat(country.points, max) : 0;
            return (
              <path
                key={shape.id}
                d={shape.d}
                className={styles.mapCountry}
                data-scored={country ? "" : undefined}
                data-active={
                  hover && country && hover.country === country ? "" : undefined
                }
                style={
                  country
                    ? ({ "--fill": heatColor(share) } as CSSProperties)
                    : undefined
                }
                tabIndex={country ? 0 : undefined}
                aria-label={
                  country
                    ? `${shape.name}: ${country.points} points`
                    : undefined
                }
                onMouseMove={
                  country
                    ? (event) =>
                        show(
                          country,
                          shape.name,
                          event.currentTarget,
                          event.clientX,
                          event.clientY,
                        )
                    : () => setHover(null)
                }
                onFocus={
                  country
                    ? (event) => show(country, shape.name, event.currentTarget)
                    : undefined
                }
                onBlur={() => setHover(null)}
              />
            );
          })}
        </svg>
      ) : (
        <div className={styles.mapLoading} aria-hidden="true" />
      )}
      <ChartTooltip
        active={hover != null}
        coordinate={hover ?? undefined}
        containerRef={containerRef}
        label={hover?.name}
        content={
          hover ? (
            <TooltipRows
              rows={[
                `Points: ${hover.country.points}${total > 0 ? ` (${((hover.country.points / total) * 100).toFixed(1)}%)` : ""}`,
                `Riders scoring: ${hover.country.riders}`,
                `Best: ${normalizeDisplayName(hover.country.best.name)} (${hover.country.best.total})`,
              ]}
            />
          ) : null
        }
      />
    </div>
  );
}

/**
 * The continents alone as a grid of dots, no borders: a quiet backdrop for a season title. Draws
 * nothing until the shapes have loaded.
 */
export function WorldSilhouette({ className }: { className?: string }) {
  const { atlas } = useWorldAtlas();
  const dots = useId();
  if (!atlas) return null;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${atlas.width} ${atlas.height}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={dots} width={5} height={5} patternUnits="userSpaceOnUse">
          <circle cx={2.5} cy={2.5} r={1.5} />
        </pattern>
      </defs>
      <path d={atlas.land} fill={`url(#${dots})`} />
    </svg>
  );
}

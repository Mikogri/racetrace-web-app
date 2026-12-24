import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { routes } from "../../../config/routes";
import { joinClassNames } from "../../../utils/join-class-names";
import type { LedgerRow, RunDetails } from "../hall-of-fame-details";
import { Facts } from "./facts";
import { Hill } from "./hill";
import {
  movingName,
  movingPhoto,
  rememberExhibit,
  splitName,
  type HallArrival,
} from "./moving";
import { useScrollStops } from "./scroll-stops";
import type { Exhibit as ExhibitItem } from "./shared";
import { layerStart, stepsHeight, useScrollSteps } from "./use-scroll-steps";
import base from "./gilt.module.css";
import styles from "./exhibit.module.css";

/** Seconds across the whole width of the gaps chart, the same for every run. */
const GAP_SCALE = 14;

/** The place after the opening and the story: the whole career, or the whole run, at once. */
const ROWS = 2;

/** The podium as distances behind the winner, drawn to one scale for all runs. */
function Gaps({ winner, details }: { winner: string; details: RunDetails }) {
  return (
    <>
      <h2>The gap</h2>
      <ol className={styles.gaps}>
        {[
          { name: winner, nation: details.nation, gap: 0 },
          ...details.chasers,
        ].map((rider) => (
          <li
            key={rider.name}
            style={{ "--at": rider.gap / GAP_SCALE } as CSSProperties}
          >
            <p>
              {rider.name}
              <span>{rider.nation}</span>
            </p>
            <div className={styles.track}>
              <i />
              <b data-before={rider.gap > GAP_SCALE * 0.6 ? "" : undefined}>
                {rider.gap ? `+${rider.gap}` : details.time}
              </b>
            </div>
          </li>
        ))}
      </ol>
      <p className={styles.small}>
        Every run in the hall is drawn to the same scale, {GAP_SCALE} seconds
        from edge to edge.
      </p>
    </>
  );
}

/**
 * The page of one rider or run: a single pinned scene. The photo that arrived from the hall stands
 * in the middle and never leaves; scrolling parts the name, tells the story on both sides of it and
 * then lays the whole career over it. The poster of a run opens into its hill instead, with every
 * moment on the slope, and the gaps come last.
 */
export function Exhibit({
  item,
  story,
  rows,
  run,
  imageAlt,
  meta,
  credit,
  action,
}: {
  item: ExhibitItem;
  story: readonly string[];
  rows: readonly LedgerRow[];
  run?: RunDetails | undefined;
  imageAlt: string;
  meta?: string | undefined;
  credit?: { text: string; url: string } | undefined;
  action?: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const count = ROWS + (run ? 2 : 1);
  const { active, goTo } = useScrollSteps(track, count);
  useScrollStops(root);
  useEffect(() => rememberExhibit(item.slug), [item.slug]);

  const [first, last] = splitName(item.name);
  const [lead, ...rest] = story;
  const layer = (index: number) => ({
    "data-layer": index,
    "data-active": index === active ? "" : undefined,
    style: layerStart(index),
  });
  const places = [
    run ? "Poster" : "Portrait",
    "Story",
    ...(run ? ["Run", "Gap"] : ["Career"]),
  ];

  return (
    <article
      ref={root}
      className={joinClassNames(base.hall, styles.exhibit)}
      data-kind={run ? "run" : "rider"}
      aria-labelledby="exhibit-title"
    >
      <div ref={track} data-stops={count} style={stepsHeight(count)}>
        <div
          className={styles.stage}
          data-pinned
          style={{ "--way": active / (count - 1) } as CSSProperties}
        >
          {run ? (
            // Takes the place of the poster and gives way to the gaps.
            <section
              className={styles.hillside}
              aria-label="Run"
              {...layer(ROWS)}
            >
              <div {...layer(count - 1)}>
                <Hill moments={rows} riding={active >= ROWS} />
              </div>
            </section>
          ) : (
            <div className={styles.nave} aria-hidden="true">
              {[1, 2, 3].map((ring) => (
                <span key={ring} style={{ "--ring": ring } as CSSProperties} />
              ))}
            </div>
          )}

          {/* A poster opens into its hill once the ride begins. */}
          <div className={styles.niche} {...(run ? layer(ROWS) : {})}>
            <div className={styles.frame} style={movingPhoto(item.slug)}>
              <img
                src={item.image}
                srcSet={item.imageSet}
                sizes={run ? "440px" : "(max-width: 800px) 46vw, 38vw"}
                alt={imageAlt}
                style={{ objectPosition: item.focus }}
              />
            </div>
          </div>
          {run ? null : <div className={styles.shade} {...layer(ROWS)} />}

          <header className={styles.opening} {...layer(0)}>
            <h1 id="exhibit-title">
              <span style={movingName(item.slug, "first")}>{first}</span>{" "}
              <span style={movingName(item.slug, "last")}>{last}</span>
            </h1>
            <div className={styles.figures}>
              <p className={styles.note}>{item.note}</p>
              <Facts slug={item.slug} />
            </div>
            <p className={styles.summary}>{item.text}</p>
          </header>

          <section className={styles.story} aria-label="Story" {...layer(1)}>
            <p className={styles.lead}>{lead}</p>
            <div>
              {rest.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {meta ? <p className={styles.small}>{meta}</p> : null}
              {action}
            </div>
          </section>

          {run ? null : (
            <section
              className={styles.career}
              aria-label="Career"
              {...layer(ROWS)}
            >
              <ol
                data-few={rows.length <= 6 ? "" : undefined}
                style={
                  {
                    "--letters": Math.max(
                      ...rows.map((row) => row.mark.length),
                    ),
                  } as CSSProperties
                }
              >
                {rows.map((row, index) => (
                  <li
                    key={row.mark + row.title}
                    style={{ "--i": index } as CSSProperties}
                  >
                    <p
                      className={styles.mark}
                      data-gold={row.gold ? "" : undefined}
                    >
                      {row.mark}
                    </p>
                    <div>
                      <h2>{row.title}</h2>
                      {row.note ? <p>{row.note}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {run ? (
            <section className={styles.finish} {...layer(count - 1)}>
              <Gaps winner={item.name} details={run} />
            </section>
          ) : null}

          <Link
            className={joinClassNames(base.link, styles.back)}
            to={routes.hallOfFame}
            state={{ exhibit: item.slug } satisfies HallArrival}
            preventScrollReset
            viewTransition
          >
            Back to the hall
          </Link>

          <nav className={styles.way} aria-label="Places in this exhibit">
            <ol>
              {places.map((place, index) => (
                <li key={place + index}>
                  <button
                    type="button"
                    data-button-variant="primary"
                    data-passed={index <= active ? "" : undefined}
                    aria-current={index === active ? "true" : undefined}
                    onClick={() => goTo(index)}
                  >
                    <span>{place}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          {credit ? (
            <p className={joinClassNames(styles.small, styles.credit)}>
              Photo:{" "}
              <a href={credit.url} target="_blank" rel="noreferrer">
                {credit.text}
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function MissingExhibit() {
  return (
    <section className={joinClassNames(base.hall, styles.missing)}>
      <h1>This exhibit is not on display</h1>
      <Link className={base.link} to={routes.hallOfFame} viewTransition>
        Back to the hall
      </Link>
    </section>
  );
}

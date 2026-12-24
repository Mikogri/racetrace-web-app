import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link } from "react-router-dom";
import { CircularCarousel } from "../../../components/effects/circular-carousel";
import { GhostFibers } from "../../../components/backgrounds/ghost-fibers";
import { joinClassNames } from "../../../utils/join-class-names";
import { Facts } from "./facts";
import {
  gilt,
  riderExhibits,
  runExhibits,
  type Exhibit,
  type GiltHallProps,
} from "./shared";
import { ScrollIndex } from "./scroll-index";
import { useScrollProgress } from "./use-scroll-progress";
import { layerStart, stepsHeight, useScrollSteps } from "./use-scroll-steps";
import { WallOpening } from "./wall-opening";
import base from "./gilt.module.css";
import styles from "./silk-hall.module.css";

/** "Records fall." does what it says, letter by letter; "Legends stay." grows in its place. */
function Closing({ exhibits }: { exhibits: readonly Exhibit[] }) {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useScrollProgress(track, (progress) =>
    stage.current?.style.setProperty("--p", progress.toFixed(4)),
  );
  return (
    <section ref={track} className={styles.closing} data-stops={2}>
      <div ref={stage} className={styles.stage} data-pinned>
        <p className={styles.fall}>
          <span className={styles.spoken}>Records fall.</span>
          {Array.from("Records fall.").map((letter, index) => (
            <span
              key={index}
              aria-hidden="true"
              style={
                {
                  // A fixed but uneven order, so the letters do not drop in a row.
                  "--wait": ((index * 5) % 13) / 13,
                  "--lean": `${((index * 7) % 11) * 9 - 45}deg`,
                } as CSSProperties
              }
            >
              {letter === " " ? "\u00a0" : letter}
            </span>
          ))}
        </p>
        <p className={styles.stay}>Legends stay.</p>
        <ul className={styles.everyone}>
          {exhibits.map((exhibit) => (
            <li key={exhibit.slug}>
              <Link to={exhibit.to}>
                {exhibit.year
                  ? `${exhibit.name} ${exhibit.year}`
                  : exhibit.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The posters on a turning cylinder; scrolling turns it run by run. */
function Runs() {
  const track = useRef<HTMLElement>(null);
  const { active, goTo } = useScrollSteps(track, runExhibits.length);
  return (
    <section
      ref={track}
      data-stops={runExhibits.length}
      style={stepsHeight(runExhibits.length)}
      aria-labelledby="silk-runs"
    >
      <div className={styles.runs} data-pinned>
        <div className={styles.carousel}>
          <CircularCarousel
            items={runExhibits.map((run) => ({
              src: run.image,
              alt: `${run.name}, ${run.note}`,
            }))}
            preset="cylinder"
            intro="none"
            cardWidth={440}
            aspectRatio={0.75}
            gap={34}
            autoplay="off"
            momentum={0.75}
            parallax={0.4}
            depthFade={0.75}
            fadeColor={gilt.ground}
            innerShade={0.45}
            cornerRadius={0}
            activeIndex={active}
            // Dragging is off so the carousel never fights the scroll position.
            draggable={false}
            onItemClick={(_, index) => goTo(index)}
          />
        </div>
        <div className={styles.runSide}>
          <h2 id="silk-runs">The runs</h2>
          <ScrollIndex
            label="Runs"
            className={styles.runIndex}
            exhibits={runExhibits}
            active={active}
            onPick={goTo}
          />
          <div className={styles.runTexts}>
            {runExhibits.map((run, index) => (
              <article
                key={run.slug}
                data-layer={index}
                style={layerStart(index)}
                inert={index !== active}
              >
                <Facts slug={run.slug} />
                <p className={styles.note}>{run.note}</p>
                <p>{run.text}</p>
                <Link className={base.link} to={run.to}>
                  View the run
                </Link>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Threads of light drift slowly behind the whole visit. After the opening, one side holds
 * an arch that never leaves the screen and the other the riders' chapters; the one being read is
 * unveiled in the arch. The runs follow on a turning cylinder.
 */
export default function SilkHall({ inductees }: GiltHallProps) {
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const riders = useMemo(() => riderExhibits(inductees), [inductees]);
  const everyone = useMemo(() => [...riders, ...runExhibits], [riders]);

  useEffect(() => {
    const node = list.current;
    if (!node) return undefined;
    // The chapter crossing this line is the one unveiled: the middle of the screen, or of the
    // part below the arch on narrow screens.
    const line = matchMedia("(max-width: 800px)").matches ? 72 : 50;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting)
            setActive(Number((entry.target as HTMLElement).dataset.index));
      },
      { rootMargin: `-${line}% 0px -${100 - line}% 0px` },
    );
    node
      .querySelectorAll("[data-index]")
      .forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, [riders]);

  return (
    <div className={joinClassNames(base.hall, styles.hall)}>
      <div className={base.pinnedEffect} aria-hidden="true">
        <GhostFibers
          glowColor={gilt.gold}
          lineColor={gilt.gold}
          secondaryColor={gilt.bronze}
          fiberStyle="lines"
          brightness={0.6}
          speed={0.1}
          flow={0.3}
          particles={0.4}
        />
      </div>

      <WallOpening inductees={inductees} />

      <div className={styles.visit}>
        <div className={styles.niche} aria-hidden="true">
          <div className={styles.arch}>
            {riders.map((chapter, index) => (
              <img
                key={chapter.slug}
                src={chapter.image}
                srcSet={chapter.imageSet}
                sizes="(max-width: 800px) 46vw, 38vw"
                alt=""
                loading={index === 0 ? "eager" : "lazy"}
                style={{ objectPosition: chapter.focus }}
                data-active={index === active ? "" : undefined}
              />
            ))}
          </div>
        </div>
        <div ref={list} className={styles.chapters}>
          {riders.map((chapter, index) => (
            <article
              key={chapter.slug}
              data-index={index}
              data-stop=""
              data-active={index === active ? "" : undefined}
              className={styles.chapter}
            >
              <h2>{chapter.name}</h2>
              <p className={styles.note}>{chapter.note}</p>
              <Facts slug={chapter.slug} />
              <p>{chapter.text}</p>
              <Link className={base.link} to={chapter.to}>
                View the exhibit
              </Link>
            </article>
          ))}
        </div>
      </div>

      <Runs />

      <Closing exhibits={everyone} />
    </div>
  );
}

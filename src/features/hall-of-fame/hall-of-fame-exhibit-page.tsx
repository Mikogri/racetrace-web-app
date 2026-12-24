import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { routes } from "../../config/routes";
import { usePageMeta } from "../../hooks/use-page-meta";
import { linkInductees, useHallOfFameRiders } from "./api/get-hall-of-fame";
import {
  findInductee,
  findRun,
  hallOfFameInductees,
} from "./hall-of-fame-content";
import { formatInductionDate } from "./hall-of-fame-format";
import styles from "./hall-of-fame.module.css";

type ExhibitProps = {
  kind: string;
  title: string;
  subtitle: string;
  meta: string;
  image: string;
  imageAlt: string;
  summary: string;
  profileId?: string | null;
};

/** Shared exhibit room. Full exhibit content comes later; for now it shows the placard. */
function Exhibit({
  kind,
  title,
  subtitle,
  meta,
  image,
  imageAlt,
  summary,
  profileId,
}: ExhibitProps) {
  return (
    <section className={styles.exhibit} aria-labelledby="exhibit-title">
      <Link className={styles.backLink} to={routes.hallOfFame}>
        <span aria-hidden="true">←</span> Return to the hall
      </Link>
      <div className={styles.exhibitBody}>
        <figure className={styles.exhibitFrame}>
          <img src={image} alt={imageAlt} />
        </figure>
        <div className={styles.exhibitCopy}>
          <p className={styles.eyebrow}>{kind}</p>
          <h1 id="exhibit-title" className={styles.exhibitTitle}>
            {title}
          </h1>
          <p className={styles.plaqueHonours}>{subtitle}</p>
          <span className={styles.heroRule} aria-hidden="true" />
          <p className={styles.plaqueMeta}>{meta}</p>
          <p className={styles.plaqueText}>{summary}</p>
          <p className={styles.exhibitNote}>
            This exhibit is being prepared. Its full story will open here soon.
          </p>
          {profileId ? (
            <div className={styles.plaqueActions}>
              <Link to={routes.rider(profileId)}>Rider profile & data</Link>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function MissingExhibit() {
  return (
    <section className={styles.exhibit}>
      <Link className={styles.backLink} to={routes.hallOfFame}>
        <span aria-hidden="true">←</span> Return to the hall
      </Link>
      <h1 className={styles.exhibitTitle}>This exhibit is not on display</h1>
    </section>
  );
}

export function InducteeExhibitPage() {
  const { slug } = useParams();
  const ridersQuery = useHallOfFameRiders();
  const inductee = useMemo(() => {
    const found = findInductee(slug);
    return found
      ? linkInductees(hallOfFameInductees, ridersQuery.data).find(
          (item) => item.slug === found.slug,
        )
      : undefined;
  }, [slug, ridersQuery.data]);
  usePageMeta({
    title: `${inductee?.name ?? "Exhibit"} | Hall of Fame | Race Trace MTB`,
    description: inductee?.summary ?? "Race Trace MTB Hall of Fame.",
  });
  if (!inductee) return <MissingExhibit />;
  return (
    <Exhibit
      kind="Inductee"
      title={inductee.name}
      subtitle={inductee.honours}
      meta={`${inductee.nation} · Inducted ${formatInductionDate(inductee.inductedOn)}`}
      image={inductee.image}
      imageAlt={`Portrait of ${inductee.name}`}
      summary={inductee.summary}
      profileId={inductee.riderId}
    />
  );
}

export function RunExhibitPage() {
  const { slug } = useParams();
  const run = findRun(slug);
  usePageMeta({
    title: `${run ? `${run.rider}, ${run.venue} ${run.year}` : "Exhibit"} | Hall of Fame | Race Trace MTB`,
    description: run?.summary ?? "Race Trace MTB Hall of Fame.",
  });
  if (!run) return <MissingExhibit />;
  return (
    <Exhibit
      kind="Legendary run"
      title={run.rider}
      subtitle={`${run.venue} ${run.year}`}
      meta={run.event}
      image={run.image}
      imageAlt={`${run.rider}, ${run.venue} ${run.year}`}
      summary={run.summary}
    />
  );
}

import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { DetailLink } from "../../components/navigation/detail-navigation";
import { routes } from "../../config/routes";
import { usePageMeta } from "../../hooks/use-page-meta";
import { linkInductees, useHallOfFameRiders } from "./api/get-hall-of-fame";
import { Exhibit, MissingExhibit } from "./gilt/exhibit";
import { riderExhibits, runExhibits } from "./gilt/shared";
import base from "./gilt/gilt.module.css";
import { hallOfFameInductees } from "./hall-of-fame-content";
import { riderDetails, runDetails } from "./hall-of-fame-details";
import { formatInductionDate } from "./hall-of-fame-format";

export function InducteeExhibitPage() {
  const { slug } = useParams();
  const ridersQuery = useHallOfFameRiders();
  const inductees = useMemo(
    () => linkInductees(hallOfFameInductees, ridersQuery.data),
    [ridersQuery.data],
  );
  const inductee = inductees.find((item) => item.slug === slug);
  const item = riderExhibits(inductees).find((rider) => rider.slug === slug);
  const details = slug ? riderDetails[slug] : undefined;
  usePageMeta({
    title: `${inductee?.name ?? "Exhibit"} | Hall of Fame | Race Trace MTB`,
    description: inductee?.summary ?? "Race Trace MTB Hall of Fame.",
  });
  if (!inductee || !item || !details) return <MissingExhibit />;
  return (
    <Exhibit
      item={item}
      story={details.story}
      rows={details.career}
      imageAlt={`Photo of ${inductee.name}`}
      credit={inductee.credit}
      meta={`In the Hall of Fame since ${formatInductionDate(inductee.inductedOn)}`}
      action={
        inductee.riderId ? (
          <DetailLink className={base.link} to={routes.rider(inductee.riderId)}>
            Rider profile and results
          </DetailLink>
        ) : null
      }
    />
  );
}

export function RunExhibitPage() {
  const { slug } = useParams();
  const run = runExhibits.find((item) => item.slug === slug);
  const details = slug ? runDetails[slug] : undefined;
  usePageMeta({
    title: `${run ? `${run.name}, ${run.note}` : "Exhibit"} | Hall of Fame | Race Trace MTB`,
    description: run?.text ?? "Race Trace MTB Hall of Fame.",
  });
  if (!run || !details) return <MissingExhibit />;
  return (
    <Exhibit
      item={run}
      story={details.story}
      rows={details.moments}
      run={details}
      imageAlt={`Poster of ${run.name}, ${run.note}`}
    />
  );
}

import { Suspense, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";
import {
  linkInductees,
  useHallOfFameRiders,
  type LinkedInductee,
} from "./api/get-hall-of-fame";
import { SilkHall } from "./gilt";
import { useScrollStops } from "./gilt/scroll-stops";
import { hallOfFameInductees } from "./hall-of-fame-content";
import { LocalFlight, wantsFlight } from "./local-flight";
import styles from "./hall-of-fame.module.css";

function Silk({ inductees }: { inductees: LinkedInductee[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollStops(rootRef);
  return (
    <div ref={rootRef} className={styles.page}>
      <Suspense fallback={<div className={styles.giltLoading} />}>
        <SilkHall inductees={inductees} />
      </Suspense>
    </div>
  );
}

/** The Hall of Fame: the legends and the runs. */
export default function HallOfFamePage() {
  usePageMeta(pageMeta.hallOfFame);
  const [params] = useSearchParams();
  const ridersQuery = useHallOfFameRiders();
  const inductees = useMemo(
    () => linkInductees(hallOfFameInductees, ridersQuery.data),
    [ridersQuery.data],
  );
  if (LocalFlight && wantsFlight(params))
    return (
      <div className={styles.page}>
        <Suspense fallback={<div className={styles.giltLoading} />}>
          <LocalFlight inductees={inductees} />
        </Suspense>
      </div>
    );
  return <Silk inductees={inductees} />;
}

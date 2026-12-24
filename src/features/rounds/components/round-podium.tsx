import { RiderLink } from "../../../components/navigation/rider-navigation";
import { AppTooltip } from "../../../components/overlays/tooltip";
import styles from "./round-podium.module.css";

export type PodiumEntry = {
  key: string;
  position: number;
  riderId: string | null;
  name: string;
  team: string;
  /** Final time, already formatted. */
  time: string;
  /** "Winner" or the gap to the winner. */
  note: string;
};

/**
 * The top three of a final as cards, second–first–third, the winner raised in the middle.
 * `entries` holds first, second and third (a missing place leaves an empty slot).
 */
export function RoundPodium({
  entries,
  label = "Podium",
}: {
  entries: ReadonlyArray<PodiumEntry | undefined>;
  label?: string;
}) {
  if (entries.every((entry) => !entry)) return null;
  return (
    <section className={styles.podium} aria-label={label}>
      {[2, 1, 3].map((position) => {
        const rider = entries[position - 1];
        if (!rider)
          return <div className={styles.podiumPlaceholder} key={position} />;
        return (
          <article
            className={`${styles.podiumColumn} ${styles[`podiumPosition${position}`]}`}
            key={rider.key}
          >
            <div className={styles.podiumCard}>
              <div className={styles.podiumIdentity}>
                <strong className={styles.podiumPosition}>{position}</strong>
                <div>
                  <AppTooltip content={rider.name}>
                    {rider.riderId ? (
                      <RiderLink riderId={rider.riderId}>
                        {rider.name}
                      </RiderLink>
                    ) : (
                      <span>{rider.name}</span>
                    )}
                  </AppTooltip>
                  <AppTooltip content={rider.team}>
                    <small>{rider.team}</small>
                  </AppTooltip>
                </div>
              </div>
              <div className={styles.podiumTime}>
                <span>{rider.time}</span>
                <small>{rider.note}</small>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

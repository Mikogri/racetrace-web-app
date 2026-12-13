import { useState } from "react";
import type { ReactNode } from "react";
import { ReflectiveCard } from "../../components/effects/reflective-card";
import { SpecularButton } from "../../components/effects/specular-button";
import { Dialog } from "../../components/overlays/dialog";
import type { RiderOverview } from "./api/get-rider-overview";
import styles from "./rider-card.module.css";

const ratings = [
  ["speed", "Speed", "SPD"],
  ["technique", "Technique", "TEC"],
  ["composure", "Composure", "COM"],
  ["racecraft", "Racecraft", "RAC"],
  ["aggression", "Aggression", "AGG"],
  ["physicality", "Physicality", "PHY"],
] as const;

/**
 * Opens the rider card from the profile photo (`children`): a faint Specular Button rim marks that
 * a card exists and lights up on hover. The card is a Reflective Card with the overall rating, skill stars, a large portrait,
 * the name plate and six rating tiles.
 */
export function RiderCard({
  card,
  name,
  team,
  category,
  photo,
  children,
}: {
  card: NonNullable<RiderOverview["statistics"]["riderCard"]>;
  name: string;
  team?: string | undefined;
  category?: string | undefined;
  photo?: string | undefined;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <SpecularButton
        className={styles.avatarButton}
        aria-label="Open Rider Card"
        radius={999}
        lineColor="#f4f4f5"
        baseColor="#2a2a2a"
        idleIntensity={0.3}
        proximity={40}
        thickness={1.4}
        onClick={() => setOpen(true)}
      >
        {children}
      </SpecularButton>
      <Dialog
        open={open}
        surface="bare"
        title={`Rider Card · ${name}`}
        onClose={() => setOpen(false)}
      >
        <ReflectiveCard
          className={styles.card}
          width={400}
          height={560}
          radius={10}
          tint="#b8a27a"
          metalness={0.9}
          roughness={0.4}
          shine={0.55}
          glare={0.5}
          tiltStrength={9}
        >
          <span className={styles.aura} aria-hidden="true" />

          <div className={styles.hero}>
            <div className={styles.rank}>
              <span className={styles.overallValue}>
                {card.overall ?? "--"}
              </span>
              <span className={styles.overallLabel}>OVR</span>
              <span className={styles.skillLabel}>Skills</span>
              <span
                className={styles.stars}
                aria-label={`${card.skills} out of 5 stars`}
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className={index < card.skills ? styles.starOn : undefined}
                  >
                    ★
                  </span>
                ))}
              </span>
            </div>
            {photo ? (
              <img className={styles.portrait} src={photo} alt="" />
            ) : null}
          </div>

          <div className={styles.plate}>
            <h3 className={styles.name}>{name}</h3>
            <p className={styles.details}>
              {team ? <span className={styles.team}>{team}</span> : null}
              {category ? (
                <span className={styles.category}>{category}</span>
              ) : null}
            </p>
          </div>

          <dl className={styles.stats}>
            {ratings.map(([key, label, short]) => (
              <div key={key} className={styles.stat}>
                <dt aria-label={label}>{short}</dt>
                <dd>{card[key]}</dd>
              </div>
            ))}
          </dl>
        </ReflectiveCard>
      </Dialog>
    </>
  );
}

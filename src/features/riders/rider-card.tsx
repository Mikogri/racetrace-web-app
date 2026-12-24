import { useId, useState } from "react";
import type { ReactNode } from "react";
import { ReflectiveCard } from "../../components/effects/reflective-card";
import { SpecularButton } from "../../components/effects/specular-button";
import { Dialog } from "../../components/overlays/dialog";
import { joinClassNames } from "../../utils/join-class-names";
import type { RiderOverview } from "./api/get-rider-overview";
import type { RiderTitleKind } from "./api/get-rider-titles";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  type CrownStyle,
  RiderCardFrame,
} from "./rider-card-frame";
import { RiderCardTopo } from "./rider-card-topo";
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
 * Card tier: the current world champion gets the white-gold rainbow card and the current World Cup
 * overall champion the gold-violet card, whatever the rating; otherwise by overall, 95+ legend
 * (violet), 90-94 ruby (red), below 90 or none sapphire (blue).
 */
const tiers = {
  champion: { min: Infinity, tint: "#f1ead8" },
  cup: { min: Infinity, tint: "#7a4ac4" },
  legend: { min: 95, tint: "#9a76e8" },
  ruby: { min: 90, tint: "#3d3436" },
  sapphire: { min: -Infinity, tint: "#7f9fd0" },
} as const;

type RiderCardTier = keyof typeof tiers;

function riderCardTier(
  overall: number | null | undefined,
  title: RiderTitleKind | undefined,
): RiderCardTier {
  // The world and World Cup titles have their own cards; continental and national fall back to the rating.
  if (title === "world") return "champion";
  if (title === "world_cup") return "cup";
  const value = overall ?? 0;
  if (value >= tiers.legend.min) return "legend";
  if (value >= tiers.ruby.min) return "ruby";
  return "sapphire";
}

/**
 * Opens the rider card from the profile photo (`children`): a faint Specular Button rim marks that
 * a card exists and lights up on hover. The card is a Reflective Card with the overall rating, skill stars, a large portrait,
 * the name plate and six ratings; its colour, frame and background follow the tier from `riderCardTier`.
 */
export function RiderCard({
  card,
  name,
  team,
  category,
  crown,
  photo,
  seed,
  title,
  country,
  children,
}: {
  card: NonNullable<RiderOverview["statistics"]["riderCard"]>;
  name: string;
  team?: string | undefined;
  category?: string | undefined;
  /** "queen" draws a diadem for women; men and unknown get a king's crown. */
  crown?: CrownStyle | undefined;
  photo?: string | undefined;
  /** Seeds the background pattern (the rider id), so each rider always gets the same one. */
  seed?: string | undefined;
  /**
   * Most prestigious current championship title (`useRiderTitles`); "world" gets the rainbow card,
   * "world_cup" the gold-violet one.
   */
  title?: RiderTitleKind | undefined;
  /** Rider's country under the skill stars: three-letter code and the flagcdn code for the flag. */
  country?: { code: string; flag?: string | undefined } | undefined;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const tier = riderCardTier(card.overall, title);
  const clipId = `${useId()}-shape`;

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
          className={joinClassNames(styles.card, styles[tier])}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          clip={`url("#${clipId}")`}
          radius={10}
          tint={tiers[tier].tint}
          metalness={0.9}
          roughness={0.4}
          shine={0.55}
          glare={0.5}
          tiltStrength={9}
          decoration={
            <RiderCardFrame tier={tier} clipId={clipId} crown={crown} />
          }
        >
          <span className={styles.aura} aria-hidden="true">
            <RiderCardTopo
              tier={tier}
              seed={seed ?? name}
              overall={card.overall}
            />
          </span>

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
                    className={
                      card.skills >= index + 1
                        ? styles.starOn
                        : card.skills > index
                          ? styles.halfStar
                          : undefined
                    }
                  >
                    ★
                    {card.skills === index + 0.5 ? (
                      <span className={styles.starOn}>★</span>
                    ) : null}
                  </span>
                ))}
              </span>
              {country ? (
                <span className={styles.country}>
                  {country.flag ? (
                    <img
                      className={styles.countryFlag}
                      src={`https://flagcdn.com/w40/${country.flag}.png`}
                      srcSet={`https://flagcdn.com/w80/${country.flag}.png 2x`}
                      alt=""
                      onError={(event) => {
                        event.currentTarget.hidden = true;
                      }}
                    />
                  ) : null}
                  {country.code}
                </span>
              ) : null}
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

// Shared by the app and the Cloudflare Function that serves round pages (functions/results/rounds).
// Node runs this file directly in tests: keep the .ts extensions.
import { formatCountryName } from "../utils/countries.ts";
import type { PageMeta } from "./seo.ts";

export type RoundSeoFacts = {
  /** The venue, or the track when the venue is unknown. */
  title: string;
  trackName?: string | null | undefined;
  countryCode?: string | null | undefined;
  competitionName?: string | null | undefined;
  season?: number | null | undefined;
  /** 0 for World Championships, which are not a numbered round. */
  roundNumber?: number | null | undefined;
};

/** The one address of a round page. */
export const roundCanonicalPath = (roundId: string | number) =>
  `/results/rounds/${encodeURIComponent(String(roundId))}`;

/** Name of a round. The number tells two rounds at one venue in one season apart. */
export function roundSeoName(round: RoundSeoFacts) {
  return [
    round.title,
    round.competitionName,
    round.season,
    round.roundNumber ? `Round ${round.roundNumber}` : null,
  ]
    .filter(Boolean)
    .join(" ");
}

export function roundSeoCountry(code: string | null | undefined) {
  const normalized = code?.trim().toUpperCase();
  const country = formatCountryName(normalized);
  return normalized && country !== normalized ? country : null;
}

/** Title and description of one round's page. */
export function roundPageMeta(round: RoundSeoFacts): PageMeta {
  const name = roundSeoName(round);
  const country = roundSeoCountry(round.countryCode);
  const track =
    round.trackName && round.trackName !== round.title ? round.trackName : null;
  const place = [track, country].filter(Boolean).join(", ");
  return {
    title: `${name}: Downhill Results | Race Trace MTB`,
    description: `${name} downhill results${place ? ` (${place})` : ""}: qualifying and finals with sector times, splits, rider gaps and race analysis.`,
  };
}

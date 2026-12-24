// Shared by the app and the Cloudflare Function that serves rider pages (functions/riders), so both
// give a rider the same title. Node runs this file directly in tests: keep the .ts extensions.
import { formatCountryName } from "../utils/countries.ts";
import { normalizeDisplayName } from "../utils/display-name.ts";
import type { PageMeta } from "./seo.ts";

export type RiderView = "statistics" | "results" | "tracks";

export type RiderSeoFacts = {
  fullName: string;
  countryCode?: string | null | undefined;
  teamName?: string | null | undefined;
  category?: string | null | undefined;
};

const categoryLabels: Record<string, string> = {
  elite_men: "Elite Men",
  elite_women: "Elite Women",
  junior_men: "Junior Men",
  junior_women: "Junior Women",
};

const titles: Record<RiderView, string> = {
  statistics: "Downhill Stats, Results & Rating",
  results: "Downhill Race Results",
  tracks: "Downhill Track Stats",
};

const contents: Record<RiderView, string> = {
  statistics: "race results, rating, pace, consistency and sector times",
  results: "every recorded downhill race result with qualifying and finals",
  tracks: "results and performance on every downhill track raced",
};

/** The one address of a rider page, whichever section it was opened from. */
export function riderCanonicalPath(riderId: string | number, view: RiderView) {
  const base = `/riders/${encodeURIComponent(String(riderId))}`;
  return view === "statistics" ? base : `${base}/${view}`;
}

/** Display values of a rider; the ones the data does not have are null. */
export function riderSeoDetails(rider: RiderSeoFacts) {
  const code = rider.countryCode?.trim().toUpperCase();
  const country = formatCountryName(code);
  return {
    name: normalizeDisplayName(rider.fullName).trim(),
    // Codes without a name here (neutral athletes included) are left out.
    country: code && country !== code ? country : null,
    team: rider.teamName ? normalizeDisplayName(rider.teamName) : null,
    category: categoryLabels[rider.category ?? ""] ?? null,
  };
}

/** Title and description of one rider's page. */
export function riderPageMeta(rider: RiderSeoFacts, view: RiderView): PageMeta {
  const { name, country, team, category } = riderSeoDetails(rider);
  const about = [
    country ? ` (${country})` : "",
    category ? `, ${category}` : "",
    team ? `, ${team}` : "",
  ].join("");
  return {
    title: `${name}: ${titles[view]} | Race Trace MTB`,
    description: `${name}${about}: ${contents[view]} on Race Trace MTB.`,
  };
}

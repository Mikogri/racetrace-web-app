// Round pages with the round's own title, description, canonical URL, basic facts and elite podiums
// in the HTML.
import { apiJson } from "../../../server/api-gateway.js";
import {
  escapeHtml,
  factList,
  serveEntityPage,
  siteUrl,
} from "../../../server/seo-page.js";
import { riderCanonicalPath } from "../../../src/config/rider-seo.ts";
import {
  roundCanonicalPath,
  roundPageMeta,
  roundSeoCountry,
  roundSeoName,
} from "../../../src/config/round-seo.ts";
import { normalizeDisplayName } from "../../../src/utils/display-name.ts";

const podiumCategories = [
  ["elite_men", "Elite Men"],
  ["elite_women", "Elite Women"],
];

export async function onRequest(context) {
  const { request } = context;
  const [, , , roundId, ...rest] = new URL(request.url).pathname.split("/");
  if (
    (request.method !== "GET" && request.method !== "HEAD") ||
    !roundId ||
    rest.some(Boolean)
  )
    return context.next();

  return serveEntityPage(context, {
    id: roundId,
    cacheKey: `/seo/rounds/${roundId}`,
    // Shorter than for riders: results arrive during a race weekend.
    seconds: 3600,
    load: async () => {
      const [round, ...podiums] = await Promise.all([
        apiJson(
          context,
          `/api/v1/rounds/${roundId}?include=track,competition_rank`,
          3000,
        ),
        ...podiumCategories.map(([category]) =>
          podium(context, roundId, category),
        ),
      ]);
      return round && { ...facts(round), podiums };
    },
    render,
  });
}

function facts(round) {
  return {
    id: round.id,
    title:
      round.tracks?.venue ??
      round.tracks?.name ??
      round.contextName ??
      "Downhill round",
    trackName: round.tracks?.name ?? null,
    countryCode: round.tracks?.countryCode ?? null,
    competitionName: round.competitionClass?.name ?? null,
    season: round.seasonYear ?? null,
    roundNumber: round.roundNumber ?? null,
  };
}

/** The first three of a final; empty before the final, or when its results do not load. */
async function podium(context, roundId, category) {
  try {
    const results = await apiJson(
      context,
      `/api/v1/rounds/${roundId}/results?category=${category}&sessionType=final&page=1&pageSize=10`,
      3000,
    );
    return (results?.items ?? [])
      .filter(
        ({ position, riderId }) => riderId && position >= 1 && position <= 3,
      )
      .sort((a, b) => a.position - b.position)
      .map(({ riderId, fullName }) => ({ riderId, fullName }));
  } catch {
    return [];
  }
}

function render(round) {
  const meta = roundPageMeta(round);
  const name = roundSeoName(round);
  const path = roundCanonicalPath(round.id);
  const podiums = round.podiums
    .map((riders, index) =>
      riders.length === 0
        ? ""
        : `<h2>${podiumCategories[index][1]} final</h2><ol>${riders
            .map(
              ({ riderId, fullName }) =>
                `<li><a href="${riderCanonicalPath(riderId, "statistics")}">${escapeHtml(normalizeDisplayName(fullName))}</a></li>`,
            )
            .join("")}</ol>`,
    )
    .join("");
  return {
    meta,
    path,
    // Not a SportsEvent: that needs exact dates, and some stored ones are a day off.
    structuredData: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Results",
          item: `${siteUrl}/results`,
        },
        { "@type": "ListItem", position: 2, name, item: `${siteUrl}${path}` },
      ],
    },
    noscript: `<h1>${escapeHtml(name)}</h1><p>${escapeHtml(meta.description)}</p>${factList(
      [
        ["Track", round.trackName],
        ["Country", roundSeoCountry(round.countryCode)],
        ["Competition", round.competitionName],
        ["Season", round.season],
      ],
    )}${podiums}<p><a href="/results">All results</a></p>`,
  };
}

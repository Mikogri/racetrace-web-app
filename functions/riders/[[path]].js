// Rider pages with the rider's own title, description, canonical URL and basic facts in the HTML.
import { apiJson } from "../../server/api-gateway.js";
import {
  escapeHtml,
  factList,
  serveEntityPage,
  siteUrl,
} from "../../server/seo-page.js";
import {
  riderCanonicalPath,
  riderPageMeta,
  riderSeoDetails,
} from "../../src/config/rider-seo.ts";

const views = { "": "statistics", results: "results", tracks: "tracks" };

export async function onRequest(context) {
  const { request } = context;
  const [, , riderId, tab = "", ...rest] = new URL(request.url).pathname.split(
    "/",
  );
  const view = Object.hasOwn(views, tab) ? views[tab] : null;
  if (
    (request.method !== "GET" && request.method !== "HEAD") ||
    !riderId ||
    !view ||
    rest.some(Boolean)
  )
    return context.next();

  return serveEntityPage(context, {
    id: riderId,
    cacheKey: `/seo/riders/${riderId}`,
    seconds: 21600,
    load: async () => {
      const rider = await apiJson(context, `/api/v1/riders/${riderId}`, 3000);
      return rider && facts(rider);
    },
    render: (rider) => render(rider, view),
  });
}

/** Only what the page shows; the age stays out, juniors are listed too. */
function facts(rider) {
  return {
    id: rider.id,
    fullName: [rider.firstName, rider.lastName].filter(Boolean).join(" "),
    countryCode: rider.nation ?? null,
    teamName: rider.teams?.find((team) => team.isCurrent)?.name ?? null,
    category: rider.currentCategory ?? null,
  };
}

function render(rider, view) {
  const meta = riderPageMeta(rider, view);
  const { name, country, team, category } = riderSeoDetails(rider);
  const path = riderCanonicalPath(rider.id, view);
  const links = [
    ["Statistics", riderCanonicalPath(rider.id, "statistics")],
    ["Results", riderCanonicalPath(rider.id, "results")],
    ["Tracks", riderCanonicalPath(rider.id, "tracks")],
    ["Rider ranking", "/ranking"],
  ]
    .map(([label, href]) => `<li><a href="${href}">${label}</a></li>`)
    .join("");
  return {
    meta,
    path,
    structuredData: {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      url: `${siteUrl}${path}`,
      mainEntity: {
        "@type": "Person",
        name,
        url: `${siteUrl}${riderCanonicalPath(rider.id, "statistics")}`,
        description: "Downhill mountain bike racer",
        ...(country && { nationality: { "@type": "Country", name: country } }),
        ...(team && { memberOf: { "@type": "SportsTeam", name: team } }),
      },
    },
    noscript: `<h1>${escapeHtml(name)}</h1><p>${escapeHtml(meta.description)}</p>${factList(
      [
        ["Country", country],
        ["Team", team],
        ["Category", category],
      ],
    )}<ul>${links}</ul>`,
  };
}

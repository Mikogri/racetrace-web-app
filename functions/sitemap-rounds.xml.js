// The sitemap of round pages, built from the API: every completed round, newest season first.
import { apiJson } from "../server/api-gateway.js";
import { loadAll, serveSitemap } from "../server/seo-page.js";
import { roundCanonicalPath } from "../src/config/round-seo.ts";

export function onRequest(context) {
  return serveSitemap(context, "/seo/sitemap-rounds", async () => {
    const load = async (path) => {
      const data = await apiJson(context, path, 15000);
      if (!data) throw new Error("Rounds unavailable");
      return data;
    };
    const seasons = await load("/api/v1/rounds/seasons");
    const lists = await loadAll(seasons.items, (season) =>
      load(`/api/v1/rounds?season=${season}&pageSize=150`),
    );
    return lists
      .flatMap(({ items }) => items)
      .filter(({ status }) => status === "completed")
      .map(({ roundId }) => roundCanonicalPath(roundId));
  });
}

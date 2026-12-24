// The sitemap of rider pages, built from the API: every rider with a Rating, so pages without
// recorded performance are not advertised. New riders appear without a deployment.
import { apiJson } from "../server/api-gateway.js";
import { loadAll, serveSitemap } from "../server/seo-page.js";
import { riderCanonicalPath } from "../src/config/rider-seo.ts";

const pageSize = 150; // the API's limit

export function onRequest(context) {
  return serveSitemap(context, "/seo/sitemap-riders", async () => {
    const load = async (page) => {
      const data = await apiJson(
        context,
        `/api/v1/riders?page=${page}&pageSize=${pageSize}`,
        30000,
      );
      if (!data) throw new Error("Riders unavailable");
      return data;
    };
    const first = await load(1);
    const others = await loadAll(
      Array.from({ length: first.totalPages - 1 }, (_, index) => index + 2),
      load,
    );
    const ids = new Set(
      [first, ...others]
        .flatMap(({ items }) => items)
        .filter(({ rating }) => rating !== null)
        .map(({ riderId }) => riderId),
    );
    return [...ids]
      .sort((a, b) => a - b)
      .map((id) => riderCanonicalPath(id, "statistics"));
  });
}

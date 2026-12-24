// Writes a page's own head and no-script content into the app's HTML, for search engines, link
// previews and AI agents that do not run the app. The app itself is unchanged.
import { cachedJson } from "./api-gateway.js";

export const siteUrl = "https://racetracemtb.com";

/**
 * Serves the app with what `render` returns for the entity `load` finds. `load` returns null for an
 * unknown entity (status 404) and throws when the API cannot answer (the plain app is served).
 */
export async function serveEntityPage(
  context,
  { id, cacheKey, seconds, load, render },
) {
  const { request, env } = context;
  // A fresh request: the visitor's conditional headers belong to the page with the entity's data.
  const shell = await env.ASSETS.fetch(new URL("/", request.url));
  if (!shell.ok) return shell;

  let entity = null;
  if (/^\d{1,18}$/.test(id))
    try {
      entity = await cachedJson(context, cacheKey, seconds, load);
    } catch {
      return shell;
    }

  const headers = new Headers(shell.headers);
  for (const name of ["etag", "last-modified", "content-length"])
    headers.delete(name);
  const html = await shell.text();
  if (!entity)
    return new Response(
      html.replace(
        "</head>",
        () => '<meta name="robots" content="noindex" />\n</head>',
      ),
      { status: 404, headers },
    );
  return new Response(writePage(html, render(entity)), { headers });
}

function writePage(html, { meta, path, structuredData, noscript }) {
  const url = `${siteUrl}${path}`;
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const head = `<title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <script type="application/ld+json">${JSON.stringify(structuredData).replaceAll("<", "\\u003c")}</script>
  </head>`;
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
    .replace(
      /<meta\s[^>]*(?:name|property)="(?:description|og:title|og:description|og:url|twitter:title|twitter:description)"[^>]*>\s*/gi,
      "",
    )
    .replace(/<link\s[^>]*rel="canonical"[^>]*>\s*/gi, "")
    .replace("</head>", () => head)
    .replace(
      '<div id="root"></div>',
      () => `<div id="root"></div>\n    <noscript>${noscript}</noscript>`,
    );
}

/** `<li>Label: value</li>` for the values that are known. */
export const factList = (facts) =>
  `<ul>${facts
    .filter(([, value]) => value)
    .map(([label, value]) => `<li>${label}: ${escapeHtml(String(value))}</li>`)
    .join("")}</ul>`;

export function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** A sitemap of the paths `load` returns, kept for a day. 503 rather than an incomplete list. */
export async function serveSitemap(context, cacheKey, load) {
  const { method } = context.request;
  if (method !== "GET" && method !== "HEAD")
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  try {
    const paths = await cachedJson(context, cacheKey, 86400, async () => {
      const found = await load();
      if (found.length === 0) throw new Error("Nothing to list");
      return found;
    });
    const urls = paths
      .map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`)
      .join("\n");
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      {
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
        },
      },
    );
  } catch {
    // Crawlers keep the previous list and come back.
    return new Response("Sitemap is temporarily unavailable.", {
      status: 503,
      headers: { "Retry-After": "3600", "Cache-Control": "no-store" },
    });
  }
}

/** Runs `load` for every item, three at a time. */
export async function loadAll(items, load) {
  const results = [];
  for (let start = 0; start < items.length; start += 3)
    results.push(
      ...(await Promise.all(items.slice(start, start + 3).map(load))),
    );
  return results;
}

// Server-only helpers of the Pages Functions. This folder is outside `functions/`, so it has no routes.

/** The API origin; throws when the gateway is not configured safely. */
export function apiOrigin(env) {
  const origin = new URL(env.API_ORIGIN);
  if (
    origin.protocol !== "https:" ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash ||
    !env.API_READ_SECRET?.trim()
  )
    throw new Error("Invalid configuration");
  return origin.origin;
}

/** Headers of an API request: the read credential and the verified client address, nothing else. */
export function apiHeaders(request, env) {
  const headers = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${env.API_READ_SECRET}`,
  });
  const clientIp = request.headers.get("CF-Connecting-IP");
  if (clientIp) headers.set("X-RaceTrace-Client-IP", clientIp);
  return headers;
}

/** GET a JSON resource. Redirects are not followed, so the credential never leaves the API. */
function apiGet(request, env, path, timeoutMs) {
  return fetch(
    new Request(`${apiOrigin(env)}${path}`, {
      headers: apiHeaders(request, env),
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    }),
  );
}

/**
 * Keeps what `load` returns for `seconds` in this data centre. Null is not kept. The named cache is
 * separate from the one that answers visitors.
 */
export async function cachedJson(context, key, seconds, load) {
  const cache = await globalThis.caches?.open("race-trace-seo");
  const cacheKey = new URL(key, context.request.url).href;
  const hit = await cache?.match(cacheKey);
  if (hit) return hit.json();
  const value = await load();
  if (cache && value !== null)
    context.waitUntil(
      cache.put(
        cacheKey,
        Response.json(value, {
          headers: { "Cache-Control": `public, max-age=${seconds}` },
        }),
      ),
    );
  return value;
}

/** The JSON of a resource, null when it does not exist. Throws on any other failure. */
export async function apiJson({ request, env }, path, timeoutMs) {
  const response = await apiGet(request, env, path, timeoutMs);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("API unavailable");
  return response.json();
}

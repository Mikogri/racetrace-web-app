import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { onRequest as riderPage } from "../functions/riders/[[path]].js";
import { onRequest as roundPage } from "../functions/results/rounds/[[path]].js";
import { onRequest as sitemap } from "../functions/sitemap-riders.xml.js";
import { onRequest as roundSitemap } from "../functions/sitemap-rounds.xml.js";

const shell = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});
const rider = {
  id: 18,
  firstName: "Loic",
  lastName: "BRUNI",
  nation: "FRA",
  birthDate: "1994-05-13",
  currentCategory: "elite_men",
  teams: [
    { name: "OLD TEAM", isCurrent: false },
    { name: "SPECIALIZED GRAVITY", isCurrent: true },
  ],
};
const invoke = (handler, path, init) =>
  handler({
    request: new Request(`https://racetracemtb.com${path}`, init),
    env: {
      API_ORIGIN: "https://api.example.com",
      API_READ_SECRET: "server-only-read-key",
      ASSETS: {
        fetch: async () =>
          new Response(shell, {
            headers: { "content-type": "text/html", etag: '"shell"' },
          }),
      },
    },
    next: async () => new Response("next"),
    waitUntil() {},
  });
const count = (html, pattern) => (html.match(pattern) ?? []).length;

test("gives every rider page its own head, once", async () => {
  globalThis.fetch = async (request) => {
    assert.equal(request.url, "https://api.example.com/api/v1/riders/18");
    assert.equal(
      request.headers.get("authorization"),
      "Bearer server-only-read-key",
    );
    return Response.json(rider);
  };
  const response = await invoke(riderPage, "/riders/18?season=2025");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("etag"), null);
  assert.match(html, /<title>Loic Bruni: Downhill Stats/);
  assert.match(
    html,
    /canonical" href="https:\/\/racetracemtb.com\/riders\/18"/,
  );
  assert.match(html, /Loic Bruni \(France\), Elite Men, Specialized Gravity:/);
  assert.match(html, /<noscript><h1>Loic Bruni<\/h1>/);
  for (const pattern of [
    /<title>/g,
    /name="description"/g,
    /rel="canonical"/g,
    /property="og:title"/g,
    /property="og:url"/g,
    /name="twitter:description"/g,
  ])
    assert.equal(count(html, pattern), 1, String(pattern));
  assert.match(html, /<script type="module"/);
  assert.equal(html.includes("1994"), false);

  const results = await (await invoke(riderPage, "/riders/18/results")).text();
  assert.match(results, /<title>Loic Bruni: Downhill Race Results/);
  assert.match(
    results,
    /href="https:\/\/racetracemtb.com\/riders\/18\/results"/,
  );
});

test("escapes names in HTML and structured data", async () => {
  globalThis.fetch = async () =>
    Response.json({ ...rider, lastName: '</script><b>"$&' });
  const html = await (await invoke(riderPage, "/riders/18")).text();
  assert.equal(/<\/script><b>/i.test(html), false);
  assert.equal(count(html, /<\/head>/g), 1);
});

test("answers 404 for unknown riders, without asking the API about malformed ids", async () => {
  globalThis.fetch = async () => new Response("{}", { status: 404 });
  const response = await invoke(riderPage, "/riders/999999");
  assert.equal(response.status, 404);
  assert.match(await response.text(), /name="robots" content="noindex"/);
  globalThis.fetch = async () => assert.fail("Malformed id reached the API");
  assert.equal((await invoke(riderPage, "/riders/abc")).status, 404);
});

test("serves the plain app when the API fails and for other addresses", async () => {
  globalThis.fetch = async () => {
    throw new Error("down");
  };
  const response = await invoke(riderPage, "/riders/18");
  assert.equal(response.status, 200);
  assert.equal(await response.text(), shell);
  for (const path of ["/riders/18/venues", "/riders/", "/riders/18/a/b"])
    assert.equal(await (await invoke(riderPage, path)).text(), "next");
});

test("lists rated riders of every page in the sitemap", async () => {
  globalThis.fetch = async (request) => {
    const page = Number(new URL(request.url).searchParams.get("page"));
    return Response.json({
      totalPages: 5,
      items: [
        { riderId: 10 - page, rating: 50 },
        { riderId: 100 + page, rating: null },
      ],
    });
  };
  const response = await invoke(sitemap, "/sitemap-riders.xml");
  assert.match(response.headers.get("content-type"), /application\/xml/);
  assert.deepEqual(
    [...(await response.text()).matchAll(/riders\/(\d+)<\/loc>/g)].map(
      (match) => match[1],
    ),
    ["5", "6", "7", "8", "9"],
  );
});

test("never publishes an incomplete sitemap", async () => {
  globalThis.fetch = async (request) =>
    request.url.includes("page=1&")
      ? Response.json({ totalPages: 2, items: [{ riderId: 1, rating: 50 }] })
      : new Response("{}", { status: 500 });
  const response = await invoke(sitemap, "/sitemap-riders.xml");
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("retry-after"), "3600");
});

const round = {
  id: 51,
  seasonYear: 2021,
  roundNumber: 5,
  tracks: { name: "Snowshoe WC Track", venue: "Snowshoe", countryCode: "USA" },
  competitionClass: { name: "World Cup" },
};
const roundApi = (results) => async (request) => {
  const url = new URL(request.url);
  if (!url.pathname.endsWith("/results")) return Response.json(round);
  return results(url.searchParams.get("category"));
};

test("gives every round page its own head and the elite podiums", async () => {
  globalThis.fetch = roundApi((category) =>
    category === "elite_men"
      ? Response.json({
          items: [
            { position: null, riderId: null, fullName: "Perfect Run" },
            { position: 2, riderId: 7, fullName: "Second RIDER" },
            { position: 1, riderId: 18, fullName: "Loic BRUNI" },
            { position: 4, riderId: 9, fullName: "Fourth RIDER" },
          ],
        })
      : new Response("{}", { status: 500 }),
  );
  const response = await invoke(roundPage, "/results/rounds/51?tab=analyze");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(
    html,
    /<title>Snowshoe World Cup 2021 Round 5: Downhill Results \| Race Trace MTB<\/title>/,
  );
  assert.match(
    html,
    /canonical" href="https:\/\/racetracemtb.com\/results\/rounds\/51"/,
  );
  assert.match(
    html,
    /<h2>Elite Men final<\/h2><ol><li><a href="\/riders\/18">Loic Bruni<\/a><\/li><li><a href="\/riders\/7">Second Rider<\/a><\/li><\/ol>/,
  );
  assert.equal(html.includes("Elite Women final"), false);
  assert.equal(count(html, /rel="canonical"/g), 1);
});

test("answers 404 for unknown rounds and the plain app when the API fails", async () => {
  globalThis.fetch = async () => new Response("{}", { status: 404 });
  assert.equal((await invoke(roundPage, "/results/rounds/999")).status, 404);
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  const response = await invoke(roundPage, "/results/rounds/51");
  assert.equal(response.status, 200);
  assert.equal(await response.text(), shell);
});

test("lists completed rounds of every season in the sitemap", async () => {
  globalThis.fetch = async (request) => {
    const url = new URL(request.url);
    if (url.pathname.endsWith("/seasons"))
      return Response.json({ items: [2027, 2026, 2025, 2024] });
    const season = Number(url.searchParams.get("season"));
    return Response.json({
      items: [
        {
          roundId: season,
          status: season === 2027 ? "scheduled" : "completed",
        },
      ],
    });
  };
  const response = await invoke(roundSitemap, "/sitemap-rounds.xml");
  assert.deepEqual(
    [...(await response.text()).matchAll(/rounds\/(\d+)<\/loc>/g)].map(
      (match) => match[1],
    ),
    ["2026", "2025", "2024"],
  );
});

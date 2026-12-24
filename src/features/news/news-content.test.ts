import { describe, expect, it } from "vitest";
import {
  filterNews,
  findNewsArticle,
  parseNewsCategories,
  parseNewsSort,
  type NewsCategory,
  type NewsSort,
  NEWS_PAGE_SIZE,
  newsArticles,
  newsPage,
  newsText,
  type NewsArticle,
} from "./news-content";

describe("news content", () => {
  it("has unique slugs and is ordered newest first", () => {
    const slugs = newsArticles.map((article) => article.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const dates = newsArticles.map((article) => article.publishedOn);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("links every article to its sources", () => {
    for (const article of newsArticles) {
      expect(article.sources.length).toBeGreaterThan(0);
      for (const source of article.sources)
        expect(source.url).toMatch(/^https:\/\//);
    }
  });

  it("finds an article by slug", () => {
    expect(findNewsArticle(newsArticles[0]?.slug)?.title).toBe(
      newsArticles[0]?.title,
    );
    expect(findNewsArticle("missing")).toBeNull();
  });

  it("reads headings and lists, but not figures, as text", () => {
    expect(
      newsText([
        "**One**",
        { heading: "Two" },
        { figure: "idler" },
        { list: [{ term: "Three", text: "Four" }] },
      ]).split(/\s+/),
    ).toEqual(["One", "Two", "Three:", "Four"]);
  });

  it("shows ten articles per page and clamps the page number", () => {
    const many = Array.from(
      { length: 23 },
      (_, index) => ({ ...newsArticles[0], slug: `a-${index}` }) as NewsArticle,
    );
    expect(NEWS_PAGE_SIZE).toBe(10);
    expect(newsPage(1, many).items).toHaveLength(10);
    expect(newsPage(3, many)).toMatchObject({ page: 3, totalPages: 3 });
    expect(newsPage(3, many).items).toHaveLength(3);
    expect(newsPage(9, many).page).toBe(3);
    expect(newsPage(0, many).page).toBe(1);
    expect(newsPage(Number.NaN, many).page).toBe(1);
  });
});

describe("filterNews", () => {
  const story = (
    slug: string,
    category: NewsCategory,
    publishedOn: string,
    title: string,
    words = 10,
  ): NewsArticle => ({
    slug,
    category,
    publishedOn,
    title,
    description: "",
    cover: { alt: "", placeholder: "" },
    body: [Array.from({ length: words }, () => "word").join(" ")],
    sources: [],
  });
  const stories = [
    story("a", "Paddock", "2026-12-01", "Maes leaves Orbea"),
    story("b", "Insights", "2026-12-10", "Beyond Gravity in Tasmania", 900),
    story("c", "Paddock", "2026-11-20", "Höll signs with a new team"),
  ];

  it("matches every word of the query, ignoring case and accents", () => {
    expect(
      filterNews({ query: "holl TEAM" }, stories).map((s) => s.slug),
    ).toEqual(["c"]);
    expect(filterNews({ query: "orbea gravity" }, stories)).toEqual([]);
  });

  it("keeps only the chosen categories", () => {
    expect(
      filterNews({ categories: ["Paddock"] }, stories).map((s) => s.slug),
    ).toEqual(["a", "c"]);
  });

  it("sorts by date, reading time or title", () => {
    const order = (sort: NewsSort) =>
      filterNews({ sort }, stories).map((s) => s.slug);
    expect(order("newest")).toEqual(["b", "a", "c"]);
    expect(order("oldest")).toEqual(["c", "a", "b"]);
    expect(order("shortest")).toEqual(["a", "c", "b"]);
    expect(order("title")).toEqual(["b", "c", "a"]);
  });

  it("reads unknown sorts as newest and ignores unknown categories", () => {
    expect(parseNewsSort("bogus")).toBe("newest");
    expect(parseNewsCategories("Tech & Science,Transfers,Paddock")).toEqual([
      "Paddock",
      "Tech & Science",
    ]);
    expect(parseNewsCategories(null)).toEqual([]);
  });
});

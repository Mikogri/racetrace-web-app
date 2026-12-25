import { startTransition, useDeferredValue, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DetailLink } from "../../components/navigation/detail-navigation";
import { TableFeedbackState } from "../../components/feedback/states";
import { MultiSelect } from "../../components/filters/multi-select";
import { SearchInput } from "../../components/forms/search-input";
import {
  PageContainer,
  PageHeader,
} from "../../components/layout/page-container";
import { Pagination } from "../../components/navigation/pagination";
import { routes } from "../../config/routes";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";
import { formatDate } from "../../utils/formatters";
import { NewsCover } from "./news-cover";
import {
  filterNews,
  NEWS_PAGE_SIZE,
  newsCategories,
  newsPage,
  newsSorts,
  parseNewsCategories,
  parseNewsSort,
  readingMinutes,
} from "./news-content";
import styles from "./news.module.css";

const categoryOptions = newsCategories.map((category) => ({
  value: category,
  label: category,
}));
const sortOptions = newsSorts.map(({ value, label }) => ({ value, label }));

/**
 * Beyond, the news page (`/beyond`): one story per row (graphic, category, date, title, opening line), ten per page. Search
 * (`?q=`), categories (`?category=`, comma separated) and order (`?sort=`) live in the URL.
 */
export default function NewsPage() {
  usePageMeta(pageMeta.news);
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const deferredQuery = useDeferredValue(query);
  const categories = parseNewsCategories(searchParams.get("category"));
  const sort = parseNewsSort(searchParams.get("sort"));
  const matches = filterNews({ query: deferredQuery, categories, sort });
  const { page, totalPages, items } = newsPage(
    Number(searchParams.get("page") ?? 1),
    matches,
  );

  /** Changes one parameter and returns to the first page. */
  const update = (key: "q" | "category" | "sort", value: string) => {
    startTransition(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete("page");
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    });
  };

  const goTo = (next: number) => {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      if (next > 1) params.set("page", String(next));
      else params.delete("page");
      return params;
    });
    window.scrollTo({ top: 0 });
  };

  const filtered = deferredQuery.trim() !== "" || categories.length > 0;

  return (
    <PageContainer className={styles.page}>
      <PageHeader
        title="Beyond"
        eyebrow="Paddock // Insights // Tech & Science"
        description="Beyond the numbers. Inside the sport. Stories from the paddock, insights into the racing, and the tech and science behind downhill, kept short and linked to their sources."
      />
      <div className={styles.toolbar}>
        <div className={styles.toolbarControls}>
          <MultiSelect
            label="Categories"
            options={categoryOptions}
            selectedValues={categories}
            onSelectionChange={(selected) =>
              update("category", selected.join(","))
            }
          />
          <MultiSelect
            label="Sort"
            mode="single"
            showValue
            options={sortOptions}
            selectedValues={[sort]}
            onSelectionChange={([selected]) =>
              update("sort", selected === "newest" ? "" : (selected ?? ""))
            }
          />
          <p className={styles.count} aria-live="polite">
            {matches.length} {matches.length === 1 ? "story" : "stories"}
            {filtered ? " found" : ""}
          </p>
        </div>
        <SearchInput
          value={query}
          placeholder="Search stories..."
          label="Search stories"
          onChange={(event) => {
            const value = event.currentTarget.value;
            setQuery(value);
            update("q", value.trim());
          }}
        />
      </div>
      {items.length === 0 ? (
        <TableFeedbackState
          type="empty"
          label="No stories found"
          description="Try another phrase or clear the category filter."
        />
      ) : (
        <ol className={styles.list}>
          {items.map((article, index) => {
            const to = routes.newsArticle(article.slug);
            return (
              <li key={article.slug}>
                <article className={styles.row}>
                  <DetailLink
                    to={to}
                    className={styles.thumb}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <span className={styles.thumbClip}>
                      <NewsCover
                        image={article.cover}
                        priority={index < 2}
                        sizes="(max-width: 760px) 100vw, (max-width: 900px) 260px, 360px"
                        showPlaceholderNote={false}
                      />
                    </span>
                  </DetailLink>
                  <div className={styles.rowBody}>
                    <p className={styles.meta}>
                      <span className={styles.category}>
                        {article.category}
                      </span>
                      <time dateTime={article.publishedOn}>
                        {formatDate(article.publishedOn)}
                      </time>
                      <span>{readingMinutes(article)} min</span>
                    </p>
                    <h2 className={styles.rowTitle}>
                      <DetailLink to={to}>{article.title}</DetailLink>
                    </h2>
                    <p className={styles.rowDescription}>
                      {article.description}
                    </p>
                    <span className={styles.more} aria-hidden="true">
                      Read article
                      <svg viewBox="0 0 16 16">
                        <path d="M3 8h10M9 4l4 4-4 4" />
                      </svg>
                    </span>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
      <Pagination
        page={page}
        totalPages={totalPages}
        pageSize={NEWS_PAGE_SIZE}
        onPageChange={goTo}
      />
    </PageContainer>
  );
}

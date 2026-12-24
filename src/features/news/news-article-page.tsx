import { useParams } from "react-router-dom";
import { NotFoundPage } from "../../app/routes/route-states";
import { PageContainer } from "../../components/layout/page-container";
import { routes } from "../../config/routes";
import { siteName } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";
import { formatDate } from "../../utils/formatters";
import { BackButton } from "../../components/navigation/back-button";
import { NewsCover } from "./news-cover";
import { Badge } from "./figure/figure";
import { HEAVIER, LIGHTER } from "./mass/physics";
import { NewsFigure } from "./news-figures";
import {
  findNewsArticle,
  readingMinutes,
  sourceHost,
  type NewsArticle,
  type NewsBlock,
  type NewsCalculation,
} from "./news-content";
import styles from "./news.module.css";

/** A paragraph's text with its `**…**` key sentences marked. */
function marked(text: string) {
  return text
    .split("**")
    .map((part, index) =>
      index % 2 === 1 ? <mark key={index}>{part}</mark> : part,
    );
}

function Calculation({
  calculation: { formula, given, lighter, heavier, difference },
}: {
  calculation: NewsCalculation;
}) {
  return (
    <section className={styles.calculation} aria-label={given}>
      <div className={styles.calculationHead}>
        <p className={styles.formula}>{formula}</p>
        <Badge kind="CALCULATED" />
      </div>
      <p className={styles.given}>{given}</p>
      <dl className={styles.results}>
        <div>
          <dt>Lighter, {LIGHTER} kg</dt>
          <dd>{lighter}</dd>
        </div>
        <div>
          <dt>Heavier, {HEAVIER} kg</dt>
          <dd>{heavier}</dd>
        </div>
      </dl>
      <p className={styles.difference}>{difference}</p>
    </section>
  );
}

function Block({ block, lead }: { block: NewsBlock; lead: boolean }) {
  if (typeof block === "string")
    return <p className={lead ? styles.lead : undefined}>{marked(block)}</p>;
  if ("heading" in block)
    return <h2 className={styles.sectionTitle}>{block.heading}</h2>;
  if ("statement" in block)
    return <p className={styles.statement}>{block.statement}</p>;
  if ("list" in block)
    return (
      <dl className={styles.points}>
        {block.list.map(({ term, text }) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    );
  if ("calculation" in block)
    return <Calculation calculation={block.calculation} />;
  return <NewsFigure kind={block.figure} />;
}

function Article({ article }: { article: NewsArticle }) {
  usePageMeta({
    title: `${article.title} | ${siteName}`,
    description: article.description,
  });
  const minutes = readingMinutes(article);
  return (
    <PageContainer className={styles.articlePage}>
      <article className={styles.article}>
        <div className={styles.back}>
          <BackButton fallback={routes.news} />
        </div>
        <header className={styles.articleHeader}>
          <p className={styles.meta}>
            <span className={styles.category}>{article.category}</span>
            <time dateTime={article.publishedOn}>
              {formatDate(article.publishedOn)}
            </time>
            <span>{minutes} min read</span>
            <span>
              {article.sources.length}{" "}
              {article.sources.length === 1 ? "source" : "sources"}
            </span>
          </p>
          <h1 className={styles.articleTitle}>{article.title}</h1>
          <p className={styles.standfirst}>{article.description}</p>
        </header>
        <figure className={styles.figure}>
          <NewsCover
            image={article.cover}
            priority
            sizes="(max-width: 1040px) 100vw, 1000px"
          />
          {article.cover.credit ? (
            <figcaption className={styles.credit}>
              {article.cover.credit}
            </figcaption>
          ) : null}
        </figure>
        <div className={styles.body}>
          {article.body.map((block, index) => (
            <Block key={index} block={block} lead={index === 0} />
          ))}
          <section className={styles.sources} aria-labelledby="news-sources">
            <h2 id="news-sources" className={styles.sourcesTitle}>
              Sources
            </h2>
            <ul>
              {article.sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.source}
                  >
                    <span className={styles.sourceHost}>
                      {sourceHost(source.url)}
                    </span>
                    <span className={styles.sourceLabel}>{source.label}</span>
                    <span className={styles.sourceArrow} aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </article>
    </PageContainer>
  );
}

/** Beyond article: headline, cover, the text with its sections and figures, and the sources. */
export default function NewsArticlePage() {
  const { slug } = useParams();
  const article = findNewsArticle(slug);
  return article ? <Article article={article} /> : <NotFoundPage />;
}

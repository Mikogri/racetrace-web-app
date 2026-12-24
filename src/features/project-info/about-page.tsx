import { PageContainer, Section } from "../../components/layout/page-container";
import { Typography } from "../../components/ui/typography";
import { aboutSections } from "./content/about-content";
import styles from "./about-page.module.css";
import { pageMeta } from "../../config/seo";
import { usePageMeta } from "../../hooks/use-page-meta";

export default function AboutPage() {
  usePageMeta(pageMeta.about);
  return (
    <PageContainer className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroTitle}>
          <div className={styles.heroDots} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <h1>Race Trace MTB</h1>
          <p className={styles.heroEyebrow}>Data &amp; Performance</p>
        </div>
        <p className={styles.heroDescription}>
          An independent analytics project built around the UCI Mountain Bike
          World Series Downhill. Explore every split from qualifying to finals,
          follow races live as the standings evolve, then return to the archive
          for detailed sector breakdowns, rider ratings, consistency trends and
          team comparisons — insights that go far beyond the official timing
          screen.
        </p>
      </header>
      {aboutSections.map((section) => (
        <Section key={section.index} className={styles.section}>
          <div className={styles.label}>
            <span>{section.index}</span>
            <span>//</span>
            <span>{section.title}</span>
          </div>
          <div className={styles.copy}>
            {section.paragraphs.map((paragraph) => (
              <Typography key={paragraph}>{paragraph}</Typography>
            ))}
          </div>
        </Section>
      ))}
    </PageContainer>
  );
}

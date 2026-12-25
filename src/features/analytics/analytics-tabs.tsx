import { prefetchAnalytics } from "./api/prefetch-analytics";
import { Tabs } from "../../components/navigation/tabs";
import { routes } from "../../config/routes";
import styles from "./analytics-tabs.module.css";

const items = [
  { label: "Season", to: routes.analytics },
  { label: "Next Round", to: routes.nextRound },
  { label: "Compare", to: routes.compare },
];

/** The Analytics inner menu, under each of its pages' headers. */
export function AnalyticsTabs() {
  return (
    <div className={styles.row}>
      <Tabs
        label="Analytics views"
        items={items}
        onIntent={prefetchAnalytics}
      />
    </div>
  );
}

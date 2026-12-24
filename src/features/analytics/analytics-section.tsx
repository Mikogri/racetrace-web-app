import type { ReactNode } from "react";
import { Panel, PanelHeader } from "../../components/ui/panel";
import sectionStyles from "../rounds/components/round-race-sections.module.css";
import styles from "./season-insights.module.css";

/** Loading placeholder of a section, the same as on a round's Analytics tab. */
export function SectionSkeleton({
  label,
  height,
}: {
  label: string;
  height?: number;
}) {
  return (
    <div
      className={sectionStyles.skeleton}
      role="status"
      aria-label={`Loading ${label}`}
      style={height ? { height } : undefined}
    >
      <span />
    </div>
  );
}

/** A section as on a round's Analytics tab: a "// Title" header with an info icon. */
export function Section({
  title,
  info,
  actions,
  children,
}: {
  title: string;
  info: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Panel bare className={sectionStyles.section}>
      <PanelHeader title={`// ${title}`} info={info} />
      {actions ? <div className={styles.actions}>{actions}</div> : null}
      {children}
    </Panel>
  );
}

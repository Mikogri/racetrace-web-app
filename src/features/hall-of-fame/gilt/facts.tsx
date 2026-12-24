import base from "./gilt.module.css";
import { hallFacts } from "./hall-facts";

/** The two figures that sum up a rider or a run. */
export function Facts({
  slug,
  className = "",
}: {
  slug: string;
  className?: string | undefined;
}) {
  const facts = hallFacts[slug];
  if (!facts) return null;
  return (
    <dl className={`${base.facts} ${className}`}>
      {facts.map((fact) => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

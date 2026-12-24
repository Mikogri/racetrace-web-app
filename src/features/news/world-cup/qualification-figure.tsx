import { useMemo, useState } from "react";
import { SegmentedControl } from "../../../components/navigation/segmented-control";
import { Figure, Key } from "../figure/figure";
import { settledStart, usePlayback } from "../figure/use-playback";
import { exampleField, flowAt, FLOW_HEIGHT, FLOW_WIDTH, slot } from "./flow";
import { eliteRules, finalSize, type EliteCategory } from "./rules";
import styles from "./world-cup.module.css";

const categories: Array<{ value: EliteCategory; label: string }> = [
  { value: "men", label: "Elite Men" },
  { value: "women", label: "Elite Women" },
];

export function CategoryControl({
  value,
  onChange,
}: {
  value: EliteCategory;
  onChange: (value: EliteCategory) => void;
}) {
  return (
    <SegmentedControl
      label="Category"
      options={categories}
      value={value}
      onChange={onChange}
    />
  );
}

/** What is going on at this moment, for the slider's text. */
function stage(moment: number) {
  if (moment < 0.41) return "Q1";
  return moment < 0.86 ? "Q2" : "Final";
}

export function QualificationFlow() {
  const [category, setCategory] = useState<EliteCategory>("men");
  const playback = usePlayback({ seconds: 14, initial: settledStart(0.95) });
  const { fromQ1, fromQ2 } = eliteRules[category];
  const field = exampleField[category];
  const final = finalSize(category);
  const riders = flowAt(category, playback.value);
  const inFinal = riders.filter((rider) => rider.inFinal).length;
  const slots = useMemo(
    () =>
      [field, field - fromQ1, final].flatMap((count, column) =>
        Array.from({ length: count }, (_, index) =>
          slot(category, column, index),
        ),
      ),
    [category, field, fromQ1, final],
  );
  return (
    <Figure
      title="From the start list to the final"
      action={<CategoryControl value={category} onChange={setCategory} />}
      slider="Stage"
      playback={playback}
      valueText={stage(playback.value)}
      legend={
        <>
          <Key mark="high">Through from Q1</Key>
          <Key mark="second">Through from Q2</Key>
          <Key mark="rest">Out</Key>
        </>
      }
      caption={`One dot is one rider. The field of ${field} is an example, as the number of starters changes from round to round. The places in the final are fixed by the 2026 rules.`}
    >
      <div>
        <dl className={styles.stages}>
          <div>
            <dt>Q1</dt>
            <dd>
              Top {fromQ1} <span>of {field} to the final</span>
            </dd>
          </div>
          <div>
            <dt>Q2</dt>
            <dd>
              Top {fromQ2} <span>of {field - fromQ1} to the final</span>
            </dd>
          </div>
          <div>
            <dt>Final</dt>
            <dd>
              {inFinal} <span>of {final} places filled</span>
            </dd>
          </div>
        </dl>
        <svg
          viewBox={`0 0 ${FLOW_WIDTH} ${FLOW_HEIGHT}`}
          className={styles.flow}
          role="img"
          aria-label={`${fromQ1} riders go from Q1 straight to the final, ${fromQ2} more follow from Q2, and ${final} start in the final.`}
        >
          {slots.map(([x, y]) => (
            <circle
              key={`${x} ${y}`}
              cx={x}
              cy={y}
              r={3}
              className={styles.slot}
            />
          ))}
          {riders.map(({ point: [x, y], state }, index) => (
            <circle
              key={index}
              cx={x.toFixed(1)}
              cy={y.toFixed(1)}
              r={8.5}
              className={styles.rider}
              data-state={state}
            />
          ))}
        </svg>
      </div>
    </Figure>
  );
}

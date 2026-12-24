import { useMemo } from "react";
import { GridMotion } from "../../../components/backgrounds/grid-motion";
import { gilt, runExhibits, type GiltHallProps } from "./shared";
import base from "./gilt.module.css";
import styles from "./wall-opening.module.css";

/**
 * First screen: a drifting wall of everything inside, photos among names and satin gold bars with
 * the years of the runs. The threads of light show through it.
 */
export function WallOpening({ inductees }: GiltHallProps) {
  const tiles = useMemo(
    () =>
      inductees.flatMap((inductee, index) => {
        const run = runExhibits[index % runExhibits.length];
        return [
          { src: inductee.imageSet.split(" ")[0] ?? inductee.image },
          index % 2 ? (
            <span className={styles.bar}>{run?.year}</span>
          ) : (
            inductee.name
          ),
        ];
      }),
    [inductees],
  );
  return (
    <header className={styles.opening} data-stop="">
      <div className={base.fill} aria-hidden="true">
        <GridMotion
          className={styles.wall}
          items={tiles}
          rows={5}
          aspectRatio={1.25}
          gap={6}
          radius={2}
          angle={-9}
          tilt={24}
          speed={14}
          dim={0.5}
          spotlight={0.8}
          fade={0.25}
          tileColor="#15120e"
          textColor={gilt.gold}
        />
      </div>
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.titleBlock}>
        <h1 id="hall-title">Hall of Fame</h1>
        <p>Careers and single descents that outlast the results sheet.</p>
      </div>
    </header>
  );
}

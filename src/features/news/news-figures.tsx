import {
  IdlerExplained,
  PivotComparison,
  SquareEdgeImpact,
} from "./high-pivot/high-pivot-figures";
import { Cornering } from "./mass/corner-figure";
import {
  Braking,
  Coasting,
  DescentMass,
  MomentumBars,
} from "./mass/straight-figures";
import { DampingSimulator, SetupUnderLoad } from "./suspension/ride-figures";
import {
  AirChambers,
  EndStroke,
  SpringCurves,
} from "./suspension/spring-figures";
import {
  ChampionshipSimulator,
  PointsCalculator,
} from "./world-cup/points-figures";
import { QualificationFlow } from "./world-cup/qualification-figure";
import { RaceTiming } from "./world-cup/timing-figure";
import type { NewsFigureKind } from "./news-content";

/** The interactive figure a story asks for at this point of its text. */
export function NewsFigure({ kind }: { kind: NewsFigureKind }) {
  switch (kind) {
    case "pivot-comparison":
      return <PivotComparison />;
    case "idler":
      return <IdlerExplained />;
    case "square-edge":
      return <SquareEdgeImpact />;
    case "spring-curves":
      return <SpringCurves />;
    case "air-chambers":
      return <AirChambers />;
    case "end-stroke":
      return <EndStroke />;
    case "damping":
      return <DampingSimulator />;
    case "setup-under-load":
      return <SetupUnderLoad />;
    case "descent-mass":
      return <DescentMass />;
    case "momentum":
      return <MomentumBars />;
    case "coasting":
      return <Coasting />;
    case "braking":
      return <Braking />;
    case "cornering":
      return <Cornering />;
    case "qualification":
      return <QualificationFlow />;
    case "race-timing":
      return <RaceTiming />;
    case "round-points":
      return <PointsCalculator />;
    case "championship":
      return <ChampionshipSimulator />;
  }
}

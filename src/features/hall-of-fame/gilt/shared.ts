import { routes } from "../../../config/routes";
import type { LinkedInductee } from "../api/get-hall-of-fame";
import { hallOfFameRuns } from "../hall-of-fame-content";

export type GiltHallProps = { inductees: LinkedInductee[] };

/** Colours for the canvas effects, which cannot read the CSS variables in `gilt.module.css`. */
export const gilt = {
  ground: "#0a0908",
  ash: "#2b2927",
  bronze: "#6b4718",
  gold: "#d9a441",
  bright: "#f8dfa3",
};

export type Exhibit = {
  slug: string;
  to: string;
  name: string;
  note: string;
  text: string;
  image: string;
  imageSet: string;
  /** Middle of the face in the photo, as `object-position`: it then stays at that place of any frame. */
  focus?: string;
  /** Year of a run; its image is an upright poster. */
  year?: number;
};

const faces: Record<string, string> = {
  "nicolas-vouilloz": "61% 53%",
  "greg-minnaar": "48% 58%",
  "sam-hill": "47% 55%",
  "gee-atherton": "38% 34%",
  "fabien-barel": "42% 49%",
  "stevie-smith": "55% 42%",
  "rachel-atherton": "50% 50%",
  "tracy-moseley": "50% 50%",
};

export const riderExhibits = (inductees: LinkedInductee[]): Exhibit[] =>
  inductees.map((inductee) => ({
    slug: inductee.slug,
    to: routes.hallOfFameInductee(inductee.slug),
    name: inductee.name,
    note: `${inductee.nation}, ${inductee.honours.replace(/^E/, "e")}`,
    text: inductee.summary,
    image: inductee.image,
    imageSet: inductee.imageSet,
    focus: faces[inductee.slug] ?? "50% 40%",
  }));

export const runExhibits: readonly Exhibit[] = hallOfFameRuns.map((run) => ({
  slug: run.slug,
  to: routes.hallOfFameRun(run.slug),
  name: run.rider,
  note: `${run.venue} ${run.year}, ${run.event}`,
  text: run.summary,
  image: run.image,
  imageSet: run.imageSet,
  year: run.year,
}));

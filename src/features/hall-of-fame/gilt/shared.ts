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
  /** What a tighter frame keeps of the photo, as `object-position`. */
  focus?: string;
  /** Year of a run; its image is an upright poster. */
  year?: number;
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
    focus: inductee.focus,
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

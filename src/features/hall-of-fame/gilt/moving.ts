import type { CSSProperties } from "react";

/**
 * Names shared by the hall and the exhibit pages: an element with the same name on both sides of a
 * navigation travels from one place to the other (View Transitions). Each may be on a page once.
 * The movement itself is in `hall-transitions.css`.
 */
export const movingPhoto = (slug: string): CSSProperties => ({
  viewTransitionName: `hof-photo-${slug}`,
  viewTransitionClass: "hof-photo",
});

/** The two parts of a name travel apart: together in the hall, across the screen in the exhibit. */
export const movingName = (
  slug: string,
  part: "first" | "last",
): CSSProperties => ({
  viewTransitionName: `hof-${part}-${slug}`,
  viewTransitionClass: "hof-title",
});

export const splitName = (name: string): [first: string, last: string] => {
  const space = name.lastIndexOf(" ");
  return [name.slice(0, space), name.slice(space + 1)];
};

/** Navigation state of a link into the hall: the hall opens at this exhibit. */
export type HallArrival = { exhibit?: string } | null;

let lastVisited: string | undefined;

/** Remembers the open exhibit, so that the hall is drawn with it already unveiled on the way back. */
export const rememberExhibit = (slug: string) => {
  lastVisited = slug;
};

/** Place of the last open exhibit among `exhibits`, or the first one. */
export const lastExhibitIndex = (exhibits: readonly { slug: string }[]) =>
  Math.max(
    0,
    exhibits.findIndex((exhibit) => exhibit.slug === lastVisited),
  );

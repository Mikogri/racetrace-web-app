import {
  createPath,
  parsePath,
  useLocation,
  type Location,
} from "react-router-dom";
import { sectionForPath } from "./rider-navigation-state";

type DetailNavigationState = {
  returnTo: string;
  sourceSection: string;
  parent?: DetailNavigationState;
};

export function getDetailNavigationState(
  state: unknown,
): DetailNavigationState | null {
  if (!state || typeof state !== "object") return null;
  const candidate = state as DetailNavigationState;
  return typeof candidate.returnTo === "string" &&
    candidate.returnTo.startsWith("/") &&
    !candidate.returnTo.startsWith("//") &&
    typeof candidate.sourceSection === "string"
    ? candidate
    : null;
}

// Tabs of a rider are one detail. Returning to a round through a rider's
// results should not create a round → rider → same round loop.
function detailKey(pathname: string) {
  return pathname.match(/\/riders\/[^/]+/)?.[0] ?? pathname.replace(/\/$/, "");
}

export function detailParent(location: Location) {
  const parent = getDetailNavigationState(location.state);
  const current = detailKey(location.pathname);
  for (let entry = parent; entry; entry = entry.parent ?? null) {
    const { pathname } = parsePath(entry.returnTo);
    if (pathname && detailKey(pathname) === current)
      return entry.parent ?? null;
  }
  return parent;
}

// Each detail owns its return path. Going back restores the parent's own
// destination, not a new link pointing back to the detail we just left.
export function useDetailNavigationState(): DetailNavigationState {
  const location = useLocation();
  const parent = detailParent(location);
  return {
    returnTo: createPath(location),
    sourceSection:
      sectionForPath(location.pathname) ??
      parent?.sourceSection ??
      location.pathname,
    ...(parent && { parent }),
  };
}

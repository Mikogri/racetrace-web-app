import { routes } from "../../config/routes";

export function sectionForPath(pathname: string) {
  // Rider links from the former home page keep their prefix.
  if (pathname.startsWith("/home/")) return routes.home;
  if (pathname.startsWith(routes.ranking)) return routes.ranking;
  if (pathname.startsWith(routes.results) || pathname.startsWith("/rounds"))
    return routes.results;
  if (pathname.startsWith(routes.live)) return routes.live;
  if (pathname.startsWith(routes.compare)) return routes.compare;
  if (pathname.startsWith(routes.fantasy)) return routes.fantasy;
  if (pathname.startsWith(routes.about)) return routes.about;
  return null;
}

function detailPrefix(section: string) {
  return section === routes.home ? "/home" : section;
}

export function riderPathForLocation(pathname: string, riderId: string) {
  const section = sectionForPath(pathname);
  return section
    ? `${detailPrefix(section)}/riders/${encodeURIComponent(riderId)}`
    : routes.rider(riderId);
}

export function riderBasePath(pathname: string, riderId: string) {
  const suffix = `/riders/${encodeURIComponent(riderId)}`;
  const index = pathname.indexOf(suffix);
  return index >= 0
    ? pathname.slice(0, index + suffix.length)
    : routes.rider(riderId);
}

/** Compare has no menu entry of its own: it is a tab of Analytics (its riders included). */
const menuSection = (section: string) =>
  section === routes.compare ? routes.analytics : section;

export function isNavigationSectionActive(
  pathname: string,
  itemPath: string,
  riderSourceSection?: string | null,
) {
  const contextualSection = sectionForPath(pathname);
  const isDetailPath =
    pathname.includes("/riders/") || pathname.startsWith("/results/rounds/");
  if (isDetailPath && contextualSection)
    return menuSection(contextualSection) === itemPath;
  if (isDetailPath && riderSourceSection)
    return menuSection(riderSourceSection) === itemPath;
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

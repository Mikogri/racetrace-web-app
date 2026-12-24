/** Season from `?season=`, or the current year. */
export function seasonFromSearch(searchParams: URLSearchParams) {
  const value = Number(searchParams.get("season"));
  return Number.isInteger(value) && value >= 1990
    ? value
    : new Date().getUTCFullYear();
}

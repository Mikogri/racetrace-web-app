import { Navigate, useLocation } from "react-router-dom";
import { routes } from "../../config/routes";
import { useRequiredRouteParam } from "./use-required-route-param";

export function LegacySessionResultsRedirect() {
  const sessionId = useRequiredRouteParam("sessionId");
  return <Navigate to={routes.liveResults(sessionId)} replace />;
}

export function LegacyRiderVenuesRedirect() {
  const riderId = useRequiredRouteParam("riderId");
  return <Navigate to={routes.riderTracks(riderId)} replace />;
}

export function LegacyRoundDetailsRedirect() {
  const roundId = useRequiredRouteParam("roundId");
  return <Navigate to={routes.round(roundId)} replace />;
}

/** `/compare…` moved under Analytics: keeps the rest of the path, the filters and the state. */
export function LegacyCompareRedirect() {
  const { pathname, search, hash, state } = useLocation();
  return (
    <Navigate
      to={{ pathname: `/analytics${pathname}`, search, hash }}
      state={state}
      replace
    />
  );
}

/** `/news…` is now `/beyond…`: keeps the article, the filters and the state. */
export function LegacyNewsRedirect() {
  const { pathname, search, hash, state } = useLocation();
  return (
    <Navigate
      to={{ pathname: pathname.replace(/^\/news/i, routes.news), search, hash }}
      state={state}
      replace
    />
  );
}

import type { ComponentProps } from "react";
import { DetailLink } from "./detail-navigation";
import { useLocation } from "react-router-dom";
import { riderPathForLocation } from "./rider-navigation-state";
import { routes } from "../../config/routes";
import {
  readMetricsFilters,
  writeMetricsFilters,
} from "../../utils/url-filters";

type RiderLinkProps = Omit<ComponentProps<typeof DetailLink>, "to"> & {
  riderId: string;
};

export function RiderLink({ riderId, ...props }: RiderLinkProps) {
  const location = useLocation();
  const search =
    location.pathname.replace(/\/$/, "") === routes.ranking
      ? writeMetricsFilters(
          new URLSearchParams(),
          readMetricsFilters(new URLSearchParams(location.search)),
        ).toString()
      : "";
  return (
    <DetailLink
      {...props}
      to={{
        pathname: riderPathForLocation(location.pathname, riderId),
        search,
      }}
    />
  );
}

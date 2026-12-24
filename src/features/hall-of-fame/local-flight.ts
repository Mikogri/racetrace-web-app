import { lazy, type ComponentType } from "react";
import type { LinkedInductee } from "./api/get-hall-of-fame";

type FlightModule = {
  default: ComponentType<{ inductees: LinkedInductee[] }>;
};

/**
 * An experimental hall that is kept out of the repository (`flight.local/`, ignored by git). Where
 * the folder exists, the development server shows it under `?layout=flight`; builds never have it.
 */
const load = import.meta.env.DEV
  ? Object.values(
      import.meta.glob<FlightModule>("./flight.local/hall-flight.tsx"),
    )[0]
  : undefined;

export const LocalFlight = load ? lazy(load) : undefined;

export const wantsFlight = (params: URLSearchParams) =>
  LocalFlight !== undefined && params.get("layout") === "flight";

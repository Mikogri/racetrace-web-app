import { lazy, type ComponentType } from "react";
import type { GiltHallProps } from "./shared";

type HallModule = { default: ComponentType<GiltHallProps> };

/**
 * `lazy` remembers a failed download, and browsers may too, so a hall that failed to load once (a new
 * deployment, a dropped connection) would stay broken. The page is reloaded for it, but only once
 * in a row, so that a file that is really missing ends in the error page and not in a loop.
 */
const RELOADED = "hall-reloaded-silk";

/** Loads on its own, with the effects it uses. */
export const SilkHall = lazy(async () => {
  try {
    const loaded = await import("./silk-hall");
    sessionStorage.removeItem(RELOADED);
    return loaded;
  } catch (error) {
    if (sessionStorage.getItem(RELOADED)) throw error;
    sessionStorage.setItem(RELOADED, "1");
    window.location.reload();
    // Keeps the loading screen until the page is gone.
    return new Promise<HallModule>(() => {});
  }
});

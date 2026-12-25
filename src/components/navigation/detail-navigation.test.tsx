import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  MemoryRouter,
  Route,
  Routes,
  createPath,
  useLocation,
} from "react-router-dom";
import { describe, expect, it } from "vitest";
import { BackButton } from "./back-button";
import { DetailLink } from "./detail-navigation";
import { RiderLink } from "./rider-navigation";
import { Tabs } from "./tabs";

function CurrentPath() {
  return <output>{createPath(useLocation())}</output>;
}

function startAt(url: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/unrelated", url]}>
      <CurrentPath />
      <Routes>
        <Route
          path="/results"
          element={
            <DetailLink to="/results/rounds/13?category=elite_men#start">
              Round
            </DetailLink>
          }
        />
        <Route
          path="/results/rounds/:id"
          element={
            <>
              <BackButton fallback="/results" />
              <RiderLink riderId="7">Rider</RiderLink>
            </>
          }
        />
        <Route
          path="/ranking"
          element={<RiderLink riderId="7">Rider</RiderLink>}
        />
        <Route
          path="/:section/riders/7/*"
          element={
            <>
              <BackButton fallback="/ranking" />
              <Tabs
                label="Rider views"
                items={[
                  { label: "Profile", to: "/results/riders/7" },
                  { label: "Tracks", to: "/results/riders/7/tracks" },
                ]}
              />
              <DetailLink to="/results/rounds/13?category=elite_men">
                Round
              </DetailLink>
            </>
          }
        />
        <Route path="*" element={null} />
      </Routes>
    </MemoryRouter>,
  );
  return {
    follow: (name: string) => user.click(screen.getByRole("link", { name })),
    back: () => user.click(screen.getByRole("button", { name: "Back" })),
    path: () => screen.getByRole("status").textContent,
  };
}

describe("Back across nested details", () => {
  it("returns from the rider to the round, then to the filtered calendar", async () => {
    const source = "/results?season=2025&classes=wc#calendar";
    const { follow, back, path } = startAt(source);
    await follow("Round");
    await follow("Rider");
    await follow("Tracks");
    await back();
    expect(path()).toBe("/results/rounds/13?category=elite_men#start");
    await back();
    expect(path()).toBe(source);
  });
  it("skips a loop when the rider's results reopen the same round", async () => {
    const source = "/results?season=2025";
    const { follow, back, path } = startAt(source);
    await follow("Round");
    await follow("Rider");
    await follow("Round");
    await back();
    expect(path()).toBe(source);
  });
  it("restores the rider's own return target when leaving a round", async () => {
    const source = "/ranking?seasons=2025&page=3";
    const { follow, back, path } = startAt(source);
    await follow("Rider");
    const profile = path();
    await follow("Round");
    await back();
    expect(path()).toBe(profile);
    await back();
    expect(path()).toBe(source);
  });
  it("uses the parent section instead of an unrelated history entry for direct links", async () => {
    const { follow, back, path } = startAt("/results/rounds/13?tab=analyze");
    await follow("Rider");
    await back();
    expect(path()).toBe("/results/rounds/13?tab=analyze");
    await back();
    expect(path()).toBe("/results");
  });
});

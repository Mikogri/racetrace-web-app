import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { ForecastSection } from "./next-round-sections";

describe("race forecast", () => {
  it("displays win probability, potential and risk instead of podium likelihood", () => {
    const prediction = {
      season: 2027,
      category: "elite_men",
      round: null,
      items: [
        {
          position: 1,
          riderId: "4",
          fullName: "Test Rider",
          countryCode: "FRA",
          teamId: null,
          teamName: null,
          podiumProbability: 70,
          predictionScore: 92.4,
          currentSeasonRating: null,
          lastTrackPace: null,
          previousSeasonRating: null,
          confidence: 90,
          winProbability: 23.4,
          potential: 92.4,
          risk: 8.6,
        },
      ],
    };
    render(
      <MemoryRouter>
        <ForecastSection
          prediction={prediction}
          loading={false}
          error={false}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText("23.4%")).toBeTruthy();
    expect(screen.getByText("92.4")).toBeTruthy();
    expect(screen.getByText("8.6%")).toBeTruthy();
    expect(screen.queryByText("70%")).toBeNull();
  });
});

import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { RiderCard } from "./rider-card";

it.each([
  [89, "89"],
  [0, "0"],
  [undefined, "--"],
])(
  "shows the stored overall (%s) and closes with Escape",
  (overall, display) => {
    render(
      <RiderCard
        name="Test Rider"
        team="Test Team"
        category="Elite Men"
        card={{
          aggression: 0,
          physicality: 100,
          composure: 83,
          technique: 91,
          speed: 80,
          racecraft: 74,
          skills: 4,
          overall,
        }}
      >
        <img alt="" />
      </RiderCard>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open Rider Card" }));
    const dialog = screen.getByRole("dialog", {
      name: "Rider Card · Test Rider",
    });
    expect(within(dialog).getByText("AGG").nextSibling).toHaveTextContent("0");
    expect(within(dialog).getByText("PHY").nextSibling).toHaveTextContent(
      "100",
    );
    expect(within(dialog).getByText("Test Team")).toBeTruthy();
    expect(within(dialog).getByText("Elite Men")).toBeTruthy();
    expect(within(dialog).getByText("OVR").previousSibling).toHaveTextContent(
      display,
    );
    expect(within(dialog).getByText("Skills")).toBeTruthy();
    expect(within(dialog).getByLabelText("4 out of 5 stars")).toBeTruthy();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  },
);

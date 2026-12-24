import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { RiderCard } from "./rider-card";
import styles from "./rider-card.module.css";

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
        country={{ code: "GBR", flag: "gb" }}
        card={{
          aggression: 0,
          physicality: 100,
          composure: 83,
          technique: 91,
          speed: 80,
          racecraft: 74,
          skills: 4.5,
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
    expect(within(dialog).getByText("GBR")).toBeTruthy();
    const stars = within(dialog).getByLabelText("4.5 out of 5 stars");
    expect(stars.querySelectorAll(`.${styles.halfStar}`)).toHaveLength(1);
    expect(stars.querySelectorAll(`.${styles.starOn}`)).toHaveLength(5);
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  },
);

it.each([
  [97, "legend"],
  [95, "legend"],
  [94, "ruby"],
  [90, "ruby"],
  [89, "sapphire"],
  [undefined, "sapphire"],
])("uses the tier frame for overall %s", (overall, tier) => {
  render(
    <RiderCard
      name="Test Rider"
      card={{
        aggression: 50,
        physicality: 50,
        composure: 50,
        technique: 50,
        speed: 50,
        racecraft: 50,
        skills: 3,
        overall,
      }}
    >
      <img alt="" />
    </RiderCard>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Open Rider Card" }));
  expect(
    screen.getByRole("dialog").querySelector("[data-tier]"),
  ).toHaveAttribute("data-tier", tier);
});

it.each([
  ["world", "champion"],
  ["world_cup", "cup"],
  ["continental", "sapphire"],
  ["national", "sapphire"],
] as const)("uses the %s title for the card tier (%s)", (title, tier) => {
  render(
    <RiderCard
      name="Test Rider"
      title={title}
      card={{
        aggression: 50,
        physicality: 50,
        composure: 50,
        technique: 50,
        speed: 50,
        racecraft: 50,
        skills: 3,
        overall: 80,
      }}
    >
      <img alt="" />
    </RiderCard>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Open Rider Card" }));
  expect(
    screen.getByRole("dialog").querySelector("[data-tier]"),
  ).toHaveAttribute("data-tier", tier);
});

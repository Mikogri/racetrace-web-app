import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { RiderCardTopo } from "./rider-card-topo";

function paths(seed: string) {
  const { container } = render(
    <RiderCardTopo tier="legend" seed={seed} overall={98} />,
  );
  return Array.from(container.querySelectorAll("path"), (path) =>
    path.getAttribute("d"),
  ).join("|");
}

it("draws the same pattern for the same rider and a different one for another", () => {
  expect(paths("113")).toBe(paths("113"));
  expect(paths("113")).not.toBe(paths("5"));
});

it("adds more to the background as the overall rises", () => {
  const count = (overall: number) =>
    render(
      <RiderCardTopo tier="sapphire" seed="7" overall={overall} />,
    ).container.querySelectorAll("*").length;
  expect(count(99)).toBeGreaterThan(count(80));
  expect(count(80)).toBeGreaterThan(count(60));
});

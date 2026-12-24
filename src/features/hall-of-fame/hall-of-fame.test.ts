import { describe, expect, it } from "vitest";
import { linkInductees } from "./api/get-hall-of-fame";
import { hallOfFameInductees, hallOfFameRuns } from "./hall-of-fame-content";
import { hallFacts } from "./gilt/hall-facts";
import { riderDetails, runDetails } from "./hall-of-fame-details";
import { formatInductionDate } from "./hall-of-fame-format";

const inducted = (uciId: string, riderId: string, inductedOn: string) => ({
  riderId,
  uciId,
  firstName: null,
  lastName: null,
  nation: null,
  gender: null,
  inductedOn,
});

describe("Hall of Fame", () => {
  it("links only inductees whose UCI id matches an inducted database rider", () => {
    const linked = linkInductees(hallOfFameInductees, [
      inducted("10002818640", "7105", "2026-12-20"),
    ]);
    const minnaar = linked.find((item) => item.slug === "greg-minnaar");
    expect(minnaar?.riderId).toBe("7105");
    // The database date wins over the content date.
    expect(minnaar?.inductedOn).toBe("2026-12-20");
    // In the database but not (yet) inducted there: stays unlinked.
    expect(linked.find((item) => item.slug === "sam-hill")?.riderId).toBeNull();
    // Not in the database at all.
    expect(
      linked.find((item) => item.slug === "nicolas-vouilloz")?.riderId,
    ).toBeNull();
  });

  it("keeps every inductee unlinked when the API is unavailable", () => {
    expect(
      linkInductees(hallOfFameInductees, undefined).every(
        (item) => item.riderId === null,
      ),
    ).toBe(true);
  });

  it("has unique slugs for exhibits", () => {
    const slugs = [...hallOfFameInductees, ...hallOfFameRuns].map(
      (item) => item.slug,
    );
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has figures and a full story for every exhibit", () => {
    const riders = hallOfFameInductees.map((item) => item.slug);
    const runs = hallOfFameRuns.map((item) => item.slug);
    expect(Object.keys(riderDetails).sort()).toEqual([...riders].sort());
    expect(Object.keys(runDetails).sort()).toEqual([...runs].sort());
    expect(Object.keys(hallFacts).sort()).toEqual([...riders, ...runs].sort());
  });

  it("formats induction dates", () => {
    expect(formatInductionDate("2026-12-15")).toBe("15 December 2026");
  });
});

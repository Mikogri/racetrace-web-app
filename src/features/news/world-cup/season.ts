import { roundPoints } from "./rules";

/** A made-up season of two elite men over nine rounds: places in Q1 and in the final. */
type Round = { q1: number; final: number | null };

const round = (q1: number, final: number | null): Round => ({ q1, final });

const results = {
  wins: [
    round(1, 1),
    round(6, null),
    round(2, 1),
    round(24, 22),
    round(1, 1),
    round(12, 19),
    round(5, 5),
    round(9, 3),
    round(3, 4),
  ],
  steady: [
    round(4, 3),
    round(3, 4),
    round(5, 4),
    round(6, 5),
    round(3, 3),
    round(7, 2),
    round(4, 5),
    round(8, 4),
    round(6, 6),
  ],
} as const satisfies Record<string, readonly Round[]>;

export const SEASON_ROUNDS = results.wins.length;

function season(rounds: readonly Round[]) {
  const totals = [0];
  rounds.forEach(({ q1, final }, index) => {
    const last = index === rounds.length - 1;
    totals.push(totals.at(-1)! + roundPoints("men", q1, final, last).total);
  });
  return { rounds, totals };
}

export const seasonRiders = [
  { tone: "wins", name: "Rider A", ...season(results.wins) },
  { tone: "steady", name: "Rider B", ...season(results.steady) },
] as const;

/** Rounds after which somebody else leads than after the one before. */
export function leadChanges() {
  const [a, b] = seasonRiders;
  const leaders = a.totals
    .slice(1)
    .map((total, index) => Math.sign(total - b.totals[index + 1]!));
  return leaders.filter(
    (leader, index) => index > 0 && leader !== leaders[index - 1],
  ).length;
}

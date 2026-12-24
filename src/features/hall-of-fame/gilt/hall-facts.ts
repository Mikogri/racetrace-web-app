export type HallFact = { value: string; label: string };

/** Figures that sum up the texts in `hall-of-fame-content.ts` and `hall-of-fame-details.ts`; keep them in step. */
export const hallFacts: Record<string, readonly HallFact[]> = {
  "nicolas-vouilloz": [
    { value: "10", label: "world titles" },
    { value: "7", label: "of them elite" },
  ],
  "greg-minnaar": [
    { value: "4", label: "elite world titles" },
    { value: "23", label: "World Cup wins, a men's record" },
  ],
  "sam-hill": [
    { value: "3", label: "elite world titles" },
    { value: "3", label: "Enduro World Series titles" },
  ],
  "gee-atherton": [
    { value: "2", label: "elite world titles" },
    { value: "2010", label: "World Cup overall" },
  ],
  "fabien-barel": [
    { value: "2004", label: "first elite world title" },
    { value: "2005", label: "second in a row" },
  ],
  "stevie-smith": [
    { value: "2013", label: "World Cup overall" },
    { value: "1st", label: "Canadian to win it" },
  ],
  "rachel-atherton": [
    { value: "5", label: "elite world titles" },
    { value: "2016", label: "every World Cup round won" },
  ],
  "anne-caroline-chausson": [
    { value: "9", label: "elite world titles" },
    { value: "2008", label: "Olympic gold in BMX" },
  ],
  "danny-hart-champery-2011": [
    { value: "11 s", label: "margin, and a little more" },
    { value: "2011", label: "world title" },
  ],
  "amaury-pierron-les-gets-2024": [
    { value: "2nd", label: "to last at the start" },
    { value: "1st", label: "at the finish" },
  ],
  "jackson-goldstone-champery-2025": [
    { value: "2:54.153", label: "winning time" },
    { value: "1st", label: "elite world title" },
  ],
  "aaron-gwin-leogang-2015": [
    { value: "0.045 s", label: "margin" },
    { value: "1", label: "pedal stroke before the chain broke" },
  ],
  "loic-bruni-les-gets-2022": [
    { value: "5th", label: "elite world title" },
    { value: "1st", label: "on home soil" },
  ],
};

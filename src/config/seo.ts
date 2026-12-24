export const siteName = "Race Trace MTB";
export const siteUrl = "https://racetracemtb.com";

export type PageMeta = {
  title: string;
  description: string;
};

const defaultDescription =
  "Explore Downhill World Cup results, live timing, rider rankings, split times and performance analytics. Compare riders and follow MTB downhill racing.";

// Titles and descriptions for the main pages. Riders and rounds get
// their own in rider-seo.ts and round-seo.ts (the entries here show while they load); live-session
// pages use a generic entry and are not in a sitemap.
export const pageMeta = {
  news: {
    title: "Beyond: Downhill MTB News | Race Trace MTB",
    description:
      "Beyond the numbers. Inside the sport. Downhill mountain bike news: team changes, transfers and events, written short and linked to their sources.",
  },
  nextRound: {
    title: "Next Downhill World Cup Round & Win Predictor | Race Trace MTB",
    description:
      "The next Downhill World Cup round with its track, dates and a winner forecast based on clean pace and race risk.",
  },
  analytics: {
    title: "Downhill Season Analytics | Race Trace MTB",
    description:
      "One downhill season at a glance: the title race, peak performances, the most competitive finals, final against pre-final places, field spread and sector impact.",
  },
  transfers: {
    title: "Downhill Team Transfers | Race Trace MTB",
    description:
      "Every downhill rider's move between teams, drawn as paths on a board you can move around.",
  },
  teams: {
    title: "Downhill Teams & Riders | Race Trace MTB",
    description:
      "Every downhill team with its current riders, and every rider with their team and rating.",
  },
  lastRound: {
    title: "Last Downhill World Cup Round | Race Trace MTB",
    description:
      "Results and analysis of the most recent Downhill World Cup round.",
  },
  results: {
    title: "Downhill World Cup Results & DH Qualifying | Race Trace MTB",
    description:
      "Downhill World Cup results for every round: qualifying, semi-finals and finals with split times, sector times and rider gaps.",
  },
  ranking: {
    title: "Downhill Rider Rankings & MTB Ratings | Race Trace MTB",
    description:
      "Downhill rider rankings based on observed race performance in the selected results. Rating combines Pace, Consistency and Result Score, not talent or potential.",
  },
  live: {
    title: "Downhill Live Timing & MTB World Cup Live Results | Race Trace MTB",
    description:
      "Follow Downhill World Cup live timing: live results, split times, sector gaps and the provisional standings while riders are on track.",
  },
  compare: {
    title: "Downhill Rider Comparison & Performance Stats | Race Trace MTB",
    description:
      "Compare two downhill riders side by side: results, sector times, ratings and performance across World Cup seasons and tracks.",
  },
  fantasy: {
    title: "MTB Downhill Fantasy Team & Predictions | Race Trace MTB",
    description:
      "Build a MTB downhill fantasy team with projected points and downhill fantasy predictions for the next World Cup round.",
  },
  about: {
    title: "About Race Trace MTB | Independent Downhill Analytics",
    description:
      "Methodology for Race Trace MTB’s downhill metrics: what Pace, Consistency, Rating and Confidence measure, and how to interpret recorded race performance.",
  },
  hallOfFame: {
    title: "Hall of Fame | Race Trace MTB",
    description:
      "The riders and runs that shaped downhill mountain biking: Race Trace MTB's Hall of Fame of legendary racers and unforgettable World Cup and World Championship runs.",
  },
  privacyPolicy: {
    title: "Privacy Policy | Race Trace MTB",
    description:
      "How Race Trace MTB processes data, which services it uses and what rights you have.",
  },
  rider: {
    title: "Downhill Rider Stats & Results | Race Trace MTB",
    description:
      "Downhill rider statistics, results, ratings and track performance from World Cup racing.",
  },
  round: {
    title: "Downhill Round Results & Analysis | Race Trace MTB",
    description:
      "Downhill round results with qualifying, finals, split times and race analysis.",
  },
  liveSession: {
    title: "Live Session Results | Race Trace MTB",
    description: "Live downhill session results with split times and gaps.",
  },
  notFound: {
    title: "Page Not Found | Race Trace MTB",
    description: defaultDescription,
  },
} satisfies Record<string, PageMeta>;

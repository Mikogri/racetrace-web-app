import vouilloz from "../../assets/hall-of-fame/riders/nicolas-vouilloz.webp";
import minnaar from "../../assets/hall-of-fame/riders/greg-minnaar.webp";
import hill from "../../assets/hall-of-fame/riders/sam-hill.webp";
import geeAtherton from "../../assets/hall-of-fame/riders/gee-atherton.webp";
import barel from "../../assets/hall-of-fame/riders/fabien-barel.webp";
import smith from "../../assets/hall-of-fame/riders/stevie-smith.webp";
import rachelAtherton from "../../assets/hall-of-fame/riders/rachel-atherton.webp";
import chausson from "../../assets/hall-of-fame/riders/anne-caroline-chausson.webp";
import hartChampery from "../../assets/hall-of-fame/runs/danny-hart-champery-2011.webp";
import pierronLesGets from "../../assets/hall-of-fame/runs/amaury-pierron-les-gets-2024.webp";
import goldstoneChampery from "../../assets/hall-of-fame/runs/jackson-goldstone-champery-2025.webp";
import gwinLeogang from "../../assets/hall-of-fame/runs/aaron-gwin-leogang-2015.webp";
import bruniLesGets from "../../assets/hall-of-fame/runs/loic-bruni-les-gets-2022.webp";
import vouilloz480 from "../../assets/hall-of-fame/riders/nicolas-vouilloz-480.webp";
import minnaar480 from "../../assets/hall-of-fame/riders/greg-minnaar-480.webp";
import hill480 from "../../assets/hall-of-fame/riders/sam-hill-480.webp";
import geeAtherton480 from "../../assets/hall-of-fame/riders/gee-atherton-480.webp";
import barel480 from "../../assets/hall-of-fame/riders/fabien-barel-480.webp";
import smith480 from "../../assets/hall-of-fame/riders/stevie-smith-480.webp";
import rachelAtherton480 from "../../assets/hall-of-fame/riders/rachel-atherton-480.webp";
import hartChampery200 from "../../assets/hall-of-fame/runs/danny-hart-champery-2011-200.webp";
import hartChampery400 from "../../assets/hall-of-fame/runs/danny-hart-champery-2011-400.webp";
import pierronLesGets200 from "../../assets/hall-of-fame/runs/amaury-pierron-les-gets-2024-200.webp";
import pierronLesGets400 from "../../assets/hall-of-fame/runs/amaury-pierron-les-gets-2024-400.webp";
import goldstoneChampery200 from "../../assets/hall-of-fame/runs/jackson-goldstone-champery-2025-200.webp";
import goldstoneChampery400 from "../../assets/hall-of-fame/runs/jackson-goldstone-champery-2025-400.webp";
import gwinLeogang200 from "../../assets/hall-of-fame/runs/aaron-gwin-leogang-2015-200.webp";
import gwinLeogang400 from "../../assets/hall-of-fame/runs/aaron-gwin-leogang-2015-400.webp";
import bruniLesGets200 from "../../assets/hall-of-fame/runs/loic-bruni-les-gets-2022-200.webp";
import bruniLesGets400 from "../../assets/hall-of-fame/runs/loic-bruni-les-gets-2022-400.webp";

/**
 * Hall of Fame content. Descriptions, photos and featured runs live here, outside the API.
 * The database only records that a rider is inducted and when (`riders.hall_of_fame_inducted_on`);
 * an inductee is linked to a database rider by UCI id, and inductees without a rider row stay unlinked.
 */

/** Date used for inductees that have no rider row in the database. */
const FIRST_INDUCTION = "2026-12-15";

export type HallOfFameInductee = {
  slug: string;
  name: string;
  nation: string;
  /** Headline honour shown on the plaque. */
  honours: string;
  /** UCI id of the matching database rider; absent when the rider is not in the database. */
  uciId?: string;
  inductedOn: string;
  image: string;
  /** `srcSet` with smaller copies: shrinking the full file in the browser leaves it jagged. */
  imageSet: string;
  /** What a tighter frame keeps of the photo, as `object-position`. */
  focus: string;
  /** Author and licence of the photo, where the licence asks for them. */
  credit?: { text: string; url: string };
  summary: string;
};

export type HallOfFameRun = {
  slug: string;
  rider: string;
  venue: string;
  year: number;
  event: "World Championships" | "World Cup";
  image: string;
  /** `srcSet` with smaller copies: shrinking the full file in the browser leaves it jagged. */
  imageSet: string;
  summary: string;
};

export const hallOfFameInductees: readonly HallOfFameInductee[] = [
  {
    slug: "nicolas-vouilloz",
    name: "Nicolas Vouilloz",
    nation: "France",
    honours: "7× elite world champion",
    inductedOn: FIRST_INDUCTION,
    image: vouilloz,
    imageSet: `${vouilloz480} 480w, ${vouilloz} 500w`,
    focus: "50% 20%",
    summary:
      "Ten world titles, seven of them elite. Vouilloz brought a methodical, almost scientific approach to downhill and defined what a professional racer looked like in the sport's first golden era.",
  },
  {
    slug: "greg-minnaar",
    name: "Greg Minnaar",
    nation: "South Africa",
    honours: "4× elite world champion",
    uciId: "10002818640",
    inductedOn: FIRST_INDUCTION,
    image: minnaar,
    imageSet: `${minnaar480} 480w, ${minnaar} 960w`,
    focus: "82% 40%",
    summary:
      "Four elite world titles and more World Cup downhill wins than any other man. The first of those titles came in 2003, the last in 2021, when Minnaar was 39.",
  },
  {
    slug: "sam-hill",
    name: "Sam Hill",
    nation: "Australia",
    honours: "3× elite world champion",
    uciId: "10014070337",
    inductedOn: FIRST_INDUCTION,
    image: hill,
    imageSet: `${hill480} 480w, ${hill} 960w`,
    focus: "55% 40%",
    summary:
      "Elite world champion in 2006, 2007 and 2010. Hill's flat-pedal style and impossible lines made him the rider other riders watched, before he went on to rule enduro.",
  },
  {
    slug: "gee-atherton",
    name: "Gee Atherton",
    nation: "Great Britain",
    honours: "2× elite world champion",
    uciId: "10003434386",
    inductedOn: FIRST_INDUCTION,
    image: geeAtherton,
    imageSet: `${geeAtherton480} 480w, ${geeAtherton} 960w`,
    focus: "30% 20%",
    summary:
      "Elite world champion in 2008 and 2014. Then Atherton went looking for the limits of the sport itself, riding exposed ridgelines and mountain faces that hardly look possible on a bike.",
  },
  {
    slug: "fabien-barel",
    name: "Fabien Barel",
    nation: "France",
    honours: "2× elite world champion",
    inductedOn: FIRST_INDUCTION,
    image: barel,
    imageSet: `${barel480} 480w, ${barel} 960w`,
    focus: "50% 0%",
    summary:
      "Elite world champion in 2004 and 2005. Barel raced with ferocious commitment and became a reference for preparation and bike development.",
  },
  {
    slug: "stevie-smith",
    name: "Stevie Smith",
    nation: "Canada",
    honours: "World Cup overall champion 2013",
    inductedOn: FIRST_INDUCTION,
    image: smith,
    imageSet: `${smith480} 480w, ${smith} 960w`,
    focus: "65% 40%",
    summary:
      "The 2013 World Cup overall champion, the first Canadian to win it. Smith's raw speed and spirit still inspire a generation of Canadian racers.",
  },
  {
    slug: "rachel-atherton",
    name: "Rachel Atherton",
    nation: "Great Britain",
    honours: "5× elite world champion",
    uciId: "10003434487",
    inductedOn: FIRST_INDUCTION,
    image: rachelAtherton,
    imageSet: `${rachelAtherton480} 480w, ${rachelAtherton} 500w`,
    focus: "50% 20%",
    summary:
      "Five elite world titles, six World Cup overalls and a perfect 2016 season, winning every round. The most dominant women's downhill racer of her era.",
  },
  {
    slug: "anne-caroline-chausson",
    name: "Anne-Caroline Chausson",
    nation: "France",
    honours: "9× elite world champion",
    inductedOn: FIRST_INDUCTION,
    image: chausson,
    imageSet: `${chausson} 250w`,
    focus: "50% 30%",
    credit: {
      text: "James F. Perry, CC BY-SA 3.0",
      url: "https://commons.wikimedia.org/wiki/File:Anne-Caroline_Chausson.jpg",
    },
    summary:
      "Nine elite downhill world titles, eight of them in a row. Chausson then went back to BMX, the sport of her childhood, and won its first Olympic gold medal for women.",
  },
];

export const hallOfFameRuns: readonly HallOfFameRun[] = [
  {
    slug: "danny-hart-champery-2011",
    rider: "Danny Hart",
    venue: "Champéry",
    year: 2011,
    event: "World Championships",
    image: hartChampery,
    imageSet: `${hartChampery200} 200w, ${hartChampery400} 400w, ${hartChampery} 720w`,
    summary:
      "On a soaked, slippery hillside Hart rode on the edge from top to bottom and took the world title by more than eleven seconds.",
  },
  {
    slug: "amaury-pierron-les-gets-2024",
    rider: "Amaury Pierron",
    venue: "Les Gets",
    year: 2024,
    event: "World Cup",
    image: pierronLesGets,
    imageSet: `${pierronLesGets200} 200w, ${pierronLesGets400} 400w, ${pierronLesGets} 720w`,
    summary:
      "Heavy rain turned the track into one of the most extreme a World Cup final has been raced on. Rider after rider went down; Pierron won by six and a half seconds.",
  },
  {
    slug: "jackson-goldstone-champery-2025",
    rider: "Jackson Goldstone",
    venue: "Champéry",
    year: 2025,
    event: "World Championships",
    image: goldstoneChampery,
    imageSet: `${goldstoneChampery200} 200w, ${goldstoneChampery400} 400w, ${goldstoneChampery} 720w`,
    summary:
      "The perfect run. Goldstone came down Champéry in 2:54.153, almost two seconds clear, for his first elite world title, and dedicated it to Stevie Smith.",
  },
  {
    slug: "aaron-gwin-leogang-2015",
    rider: "Aaron Gwin",
    venue: "Leogang",
    year: 2015,
    event: "World Cup",
    image: gwinLeogang,
    imageSet: `${gwinLeogang200} 200w, ${gwinLeogang400} 400w, ${gwinLeogang} 720w`,
    summary:
      "The chainless run. His chain snapped on the first pedal stroke, so Gwin pumped and carried speed the whole way down, and still won by 0.045 seconds.",
  },
  {
    slug: "loic-bruni-les-gets-2022",
    rider: "Loïc Bruni",
    venue: "Les Gets",
    year: 2022,
    event: "World Championships",
    image: bruniLesGets,
    imageSet: `${bruniLesGets200} 200w, ${bruniLesGets400} 400w, ${bruniLesGets} 720w`,
    summary:
      "A fifth elite world title and the first on home soil, leading an all-French podium in front of a crowd that shook the valley.",
  },
];

export function findInductee(slug: string | undefined) {
  return hallOfFameInductees.find((inductee) => inductee.slug === slug);
}

export function findRun(slug: string | undefined) {
  return hallOfFameRuns.find((run) => run.slug === slug);
}

import highPivotCover from "../../assets/news/high-pivot-explained.webp";
import highPivotCover480 from "../../assets/news/high-pivot-explained-480.webp";
import highPivotCover1000 from "../../assets/news/high-pivot-explained-1000.webp";
import worldCupCover from "../../assets/news/downhill-world-cup-explained.webp";
import worldCupCover480 from "../../assets/news/downhill-world-cup-explained-480.webp";
import worldCupCover1000 from "../../assets/news/downhill-world-cup-explained-1000.webp";
import weightCover from "../../assets/news/does-rider-weight-make-you-faster.webp";
import weightCover480 from "../../assets/news/does-rider-weight-make-you-faster-480.webp";
import weightCover1000 from "../../assets/news/does-rider-weight-make-you-faster-1000.webp";
import suspensionCover from "../../assets/news/suspension-setup-explained.webp";
import suspensionCover480 from "../../assets/news/suspension-setup-explained-480.webp";
import suspensionCover1000 from "../../assets/news/suspension-setup-explained-1000.webp";

/**
 * News articles, kept in the app rather than the API. Newest first. Covers without an authorised
 * image (`src`) render as a labelled placeholder describing the photo that belongs there.
 */
export type NewsImage = {
  alt: string;
  /** An authorised image; until there is one, the placeholder describes the intended photo. */
  src?: string;
  /** Smaller copies of `src`, so the browser never shrinks a large file into a jagged thumbnail. */
  srcSet?: string;
  credit?: string;
  /** Focal point when the image is cropped to 16:9 (CSS `object-position`). */
  position?: string;
  placeholder: string;
};

/** Interactive figures drawn for the stories (see `news-figures.tsx`). */
export type NewsFigureKind =
  | "pivot-comparison"
  | "idler"
  | "square-edge"
  | "spring-curves"
  | "air-chambers"
  | "end-stroke"
  | "damping"
  | "setup-under-load"
  | "descent-mass"
  | "momentum"
  | "coasting"
  | "braking"
  | "cornering"
  | "qualification"
  | "race-timing"
  | "round-points"
  | "championship";

/** A worked example: the formula, what it is applied to and the result for two systems. */
export type NewsCalculation = {
  formula: string;
  given: string;
  lighter: string;
  heavier: string;
  difference: string;
};

/** A piece of a story in reading order; a plain string is a paragraph, `**…**` its key sentence. */
export type NewsBlock =
  | string
  | { heading: string }
  | { statement: string }
  | { list: ReadonlyArray<{ term: string; text: string }> }
  | { calculation: NewsCalculation }
  | { figure: NewsFigureKind };

/** The sections of Beyond, in the order of the category filter; every story belongs to one. */
export const newsCategories = [
  "Paddock",
  "Insights",
  "Tech & Science",
] as const;
export type NewsCategory = (typeof newsCategories)[number];

export type NewsArticle = {
  slug: string;
  category: NewsCategory;
  /** ISO date (YYYY-MM-DD). */
  publishedOn: string;
  title: string;
  description: string;
  cover: NewsImage;
  body: readonly NewsBlock[];
  sources: ReadonlyArray<{ label: string; url: string }>;
};

export const NEWS_PAGE_SIZE = 10;

export const newsArticles: readonly NewsArticle[] = [
  {
    slug: "downhill-world-cup-explained",
    category: "Insights",
    publishedOn: "2026-12-24",
    title: "Downhill World Cup Explained",
    description:
      "World Cups, World Championships, qualifying, points and everything you need to follow downhill racing.",
    cover: {
      src: worldCupCover,
      srcSet: `${worldCupCover480} 480w, ${worldCupCover1000} 1000w, ${worldCupCover} 1672w`,
      alt: "A course marked with UCI tape running down a grassy slope below snowy mountains, titled Downhill World Cup Explained, with symbols for qualifying, finals, points and overall",
      credit: "Graphic: Race Trace MTB",
      placeholder: "Taped downhill course below mountains",
    },
    body: [
      "One rider, one track, one clock. Downhill is easy to watch and surprisingly hard to follow: a rider can miss the first cut and still win the race, or win three rounds and lose the season. **This guide covers how riders reach the final, what they score there and which titles they race for.** The numbers are the 2026 rules.",
      { heading: "What is downhill racing?" },
      "Downhill, DHI in the results, is an individual time trial. Riders start one at a time and race down a marked course of rocks, roots, jumps and steep corners. **The fastest time from the start gate to the finish line wins.** Tracks in the 2026 World Cup ran from about 1.6 km at Lake Placid to 2.4 km at Whistler, and a run usually takes a few minutes.",
      "There are four categories, each with its own race: Elite Men and Elite Women, for riders aged 19 and over, and Junior Men and Junior Women, for those aged 17 and 18.",
      { heading: "World Cup vs World Championships" },
      "The names sound alike, the prizes do not. **The World Cup is a season. The World Championships are one race.**",
      {
        list: [
          {
            term: "World Cup round",
            text: "One stop of the series. The fastest rider in the final wins that round. In 2026 there were nine for downhill.",
          },
          {
            term: "World Cup overall",
            text: "Points from every round added up. Whoever has the most after the last one wins the overall title.",
          },
          {
            term: "World Championships",
            text: "Held once a year, with riders entered by their national federations. The winner is World Champion and wears the rainbow jersey in downhill until the next championships. The result adds nothing to the World Cup overall.",
          },
        ],
      },
      "So one season can have a different winner at every round, an overall winner and a World Champion, and they can all be different people.",
      "The format differs as well. At the 2026 World Championships in Val di Sole, a single qualifying run let up to 80 men and 40 women into the final, and the UCI ranking, not qualifying, set the start order. **For the elite, a World Cup final is far harder to get into.**",
      { heading: "How a race weekend works" },
      "Exact timetables vary, but the order stays the same.",
      {
        list: [
          {
            term: "Track walk",
            text: "Riders inspect the course on foot, before any bike is allowed on it. They look for lines: where to brake, what to jump, which side of a root stays dry.",
          },
          {
            term: "Practice",
            text: "Those ideas meet the ground. Riders repeat sections, compare lines and adjust the bike. At least two training runs are compulsory before qualifying.",
          },
          {
            term: "Qualifying",
            text: "The first timed runs. They decide who reaches the final and when each rider starts. The elite also score points here.",
          },
          {
            term: "Final",
            text: "Finalists get one more practice session on the day, then a single run that counts.",
          },
        ],
      },
      "The track keeps changing. Ruts deepen, rocks come loose, rain arrives. A line that was fastest in practice may be gone by the final, so riders keep a second option ready. They also choose where to take risks: qualifying needs a safe place and good points, the final rewards the rider who dares more without crashing.",
      { heading: "Qualifying: Q1, Q2 and the final" },
      "Elite riders get up to two chances. Everyone starts in Q1. **The fastest 20 men and 10 women go straight to the final and skip Q2.** All the others ride again in Q2, where 10 more men and 5 more women go through. That makes 30 men and 15 women in the final.",
      { figure: "qualification" },
      "Q2 starts from zero. A Q1 time does not carry over, and no reputation helps: a top-ranked rider who crashes in Q1 has to earn a place in Q2 like anyone else.",
      "**Juniors have one qualifying run and no Q2.** The top 20 men and top 10 women reach their final.",
      "Getting to the start line is a contest of its own. Places go mainly to registered teams, riders high in the UCI ranking, national federations and the best of the continental series. Reigning world, continental and national champions may start too. And if a final has to be cancelled, the first qualifying round becomes the result.",
      "None of this is permanent. Until the end of 2024 there was a semi-final, top-ranked riders had protected places, and only 10 women reached the final. Q2 replaced the semi-final in 2025. **When you look at old results, check the rules of that season first.**",
      { heading: "Finals and race timing" },
      "The final runs in reverse. Riders from Q2 start first, those from Q1 follow, and the fastest in Q1 goes last. At least a minute separates the riders, and two minutes the last ten. That is why the tension builds: the favourites come at the end, often on the most worn track.",
      "The rider with the best time so far waits in the hot seat. **Only the final decides the round.** Times from Q1 and Q2 are not added to it, so the thirtieth qualifier can win.",
      "Timing points along the course show how a run is going. A split is the total time from the start to that point. A sector is the time between two points. Splits tell you who is ahead, sectors tell you where it happened.",
      { figure: "race-timing" },
      "Three abbreviations stand in for a time. **DNS** means the rider did not start. **DNF** means they did not finish, or took more than twice as long as the first time set. **DSQ** means they were disqualified for breaking a rule.",
      { heading: "Points and the overall" },
      "Elite riders score twice in a round. Q1 pays 50 points to the winner, down to 5 for the last direct place in the final. The final pays 250, 210 and 180 to the top three, and everyone who finishes it scores. Q2 gives a place in the final but no points.",
      { figure: "round-points" },
      "This has an odd effect. A rider who comes through Q2 and wins the final takes 250 points. A rider who won Q1 and finished second takes 260. **The winner of the race is not always the one who gains most in the standings.**",
      "In the last round of the season Q1 pays nothing, so the most anyone can take there is 250 instead of 300. Juniors score only in their finals all year, from 60 points for a win.",
      "The overall is simply the running total, and no results are dropped. That rewards riders who keep scoring when they cannot win.",
      { figure: "championship" },
      "If two riders finish the season level, the one with more first places is ahead, then second places and so on, counted by the points taken in each round. If that does not split them, the most recent round does.",
      {
        statement:
          "A race rewards the fastest run. The overall rewards the rider who never has a bad weekend.",
      },
      "**Do not mix these points with the UCI ranking.** That is a separate table with its own scale, collected at many kinds of events, and it helps to decide who may enter and when they start. In 2026 a normal World Cup final was worth 250 World Cup points but 200 ranking points, and the World Championships title 300 ranking points and no World Cup points at all.",
      { heading: "Understanding the results" },
      "Start with three questions. Which session is it: Q1, Q2 or the final? How big is the gap, not only the position? And where on the track did it open up? Tenth place, one second down, can be a better ride than fifth place in a weaker field.",
      "That is what Race Trace is for. Results holds the sessions of each round with their splits, and rider profiles show how someone performs over time. Pace compares a rider's speed with the field, mostly from sector times. Rating combines pace, consistency and finishing positions.",
      "**The Race Trace Rating is our own measure.** It is independent of the UCI, gives no points and decides no title. Use it to see how well someone has been riding, and the official standings to see what they have won.",
      "Now pick a rider for the next round. Watch their Q1, check their splits in the final and see what the result does to the overall. After one weekend, the rest will make sense.",
    ],
    sources: [
      {
        label:
          "UCI Cycling Regulations, part 4: Mountain bike, version of 1 January 2026 (articles 4.3.001–4.3.022, 4.11.001–4.11.020 and annex 3)",
        url: "https://assets.ctfassets.net/761l7gh5x5an/6qYIYIddcAPjN248n7tVDI/952938d168fc58dff91242d076230446/4-MTB-20260101-E.pdf",
      },
      {
        label: "UCI: Rule changes for mountain bike on 1 January 2026",
        url: "https://assets.ctfassets.net/761l7gh5x5an/1KTLUdyYs5GpBYK6N17Arr/95c4c64e4c344b13754fdcdc79d20968/UCI_MTB_Rules_-_Part_IV_-_Rule_Changes_on_01.01.2026_-_ENG.pdf",
      },
      {
        label:
          "UCI Mountain Bike World Series: The qualifying format introduced in 2025",
        url: "https://ucimtbworldseries.com/news/key-developments-unveiled-for-the-whoop-uci-mountain-bike-world-series",
      },
      {
        label: "UCI: What is mountain bike downhill?",
        url: "https://www.uci.org/article/what-is-mountain-bike-downhill/5f2uwAYz9gO6vIQsx5p2US",
      },
      {
        label:
          "UCI: Mountain Bike World Championships, the history, the formats and the legends",
        url: "https://www.uci.org/article/uci-mountain-bike-world-championships-the-history-the-formats-and-the-legends/5xzmwV5qEpY2gvEQWNUKru",
      },
      {
        label:
          "Pinkbike: Elite qualifying at the 2026 Val di Sole World Championships",
        url: "https://www.pinkbike.com/news/results-elite-qualifying-at-the-2026-val-di-sole-dh-world-championships.html",
      },
      {
        label:
          "MTB-News: 2026 World Championships qualifying, field and start order (in German)",
        url: "https://www.mtb-news.de/news/downhill-wm-2026-qualifikation-stevens-mcnab-baumann-vorn-hoell-dritte-hartenstern-verletzt-raus/",
      },
      {
        label:
          "MTB-News: World Cup points mixed up with ranking points in 2026 (in German)",
        url: "https://www.mtb-news.de/?p=398465",
      },
      {
        label: "Wideopen: The 2025 World Cup changes",
        url: "https://www.wideopenmountainbike.com/2024/10/2025-world-cup-changes-released-by-uci-and-wbd",
      },
      {
        label:
          "Red Bull: UCI World Championships explained, the rainbow jersey",
        url: "https://www.redbull.com/gb-en/uci-world-championships-explained",
      },
    ],
  },
  {
    slug: "does-rider-weight-make-you-faster",
    category: "Tech & Science",
    publishedOn: "2026-12-22",
    title: "Does Rider Weight Make You Faster?",
    description:
      "How body mass affects speed, momentum, braking and cornering in downhill racing.",
    cover: {
      src: weightCover,
      srcSet: `${weightCover480} 480w, ${weightCover1000} 1000w, ${weightCover} 1672w`,
      alt: "Drawing of a seesaw with an 83 kg weight on one side and a heavier 113 kg weight, 36.1% more, on the other, titled Does Rider Weight Make You Faster, with Leogang labelled fast and open and Champéry steep and tight",
      credit: "Graphic: Race Trace MTB",
      placeholder: "Two weights on a seesaw",
    },
    body: [
      "Ask around any start hut and someone will tell you that heavier riders are faster downhill. There is real physics behind the claim, and just as much that it leaves out. **Whether mass helps depends on what the track asks for.**",
      { heading: "Does weight really matter?" },
      "Picture two tracks. Leogang is known for its extremely high speeds, and on fast, open ground air drag takes a growing share of a rider's speed. Champéry is short, technical and has been called the steepest course in World Cup downhill. There the work is braking, finding grip and changing direction in time. They illustrate two sets of forces here. Neither proves that a certain body weight wins.",
      "Start with gravity, because it is where the myth begins. A heavier rider is pulled down the hill harder, but there is also more mass to get moving, in exactly the same proportion. The two cancel out. **Without air, a light and a heavy rider would roll down the same slope side by side.**",
      "To see what changes, we compare two complete systems, rider plus bike: one of 83 kg and one of 113 kg, 36.1% heavier. Every number below is a calculation, not data from a race.",
      { heading: "Aerodynamics: why heavier riders can be faster" },
      "Air does not care what you weigh. Drag depends on your speed, the density of the air and your drag area, CdA: how big you are to the wind and how cleanly it flows around you. But the same push slows a heavier system less.",
      {
        calculation: {
          formula: "a = F / m",
          given: "Slowing caused by 85 N of air drag at 60 km/h",
          lighter: "1.024 m/s²",
          heavier: "0.752 m/s²",
          difference: "26.5% less slowing for the heavier system",
        },
      },
      "Drag grows with the square of speed, so this hardly matters off the start and matters a lot when flat out. In the model below, on a 20% slope, both systems do about 28 km/h after five seconds. After twenty, the heavier one is over 7 km/h quicker.",
      { figure: "descent-mass" },
      "There is a catch: **we gave both riders the same drag area.** A bigger body usually meets more air, and posture, kit and build all change CdA. Give the heavier rider 36% more of it and the advantage disappears completely. A light rider in a tight tuck can beat a heavy one sitting up.",
      { heading: "Momentum: carrying speed" },
      "Momentum is mass times speed. At 60 km/h the lighter system carries about 1,383 kg·m/s and the heavier one about 1,883.",
      { figure: "momentum" },
      "Now imagine a fast descent running out onto flatter ground, like the Motorway, the fast, straight run towards the finish at Fort William. With equal drag, the heavier system holds its speed for longer.",
      "It is tempting to count that as a second advantage, on top of the aerodynamic one. It is not. **“More momentum” and “less slowing from the same drag” are two ways of describing one effect.**",
      "Drag is not the only thing slowing you, either. Tyres flex, suspension turns movement into heat and every rock takes a little speed. To a first approximation these losses grow with the load on the wheels, so extra mass gives no free pass. The slower and rougher the ground, the more they count and the smaller the gap.",
      { figure: "coasting" },
      "Extra mass also has to be brought up to speed again. After a slow corner, the same pedalling power accelerates a heavier system less.",
      { heading: "Braking: the cost of extra mass" },
      "Everything that rolls carries kinetic energy, and slowing down means getting rid of it, mostly as heat in the brakes.",
      {
        calculation: {
          formula: "E = ½mv²",
          given: "Energy to shed when slowing from 60 to 20 km/h",
          lighter: "10.25 kJ",
          heavier: "13.95 kJ",
          difference: "36.1% more energy for the heavier system",
        },
      },
      "On a track with one braking zone after another, that is more work for rotors, pads and hands. **It does not automatically mean a longer braking distance.** If both riders brake with the same force, the heavier one needs more room. But a heavier system also presses its tyres harder into the ground. In a simple friction model, the largest possible braking force grows with that load, and mass cancels out again.",
      { figure: "braking" },
      "Real braking sits between these two cases. Hot brakes can fade. Loose ground, tyre compound and pressure change the grip. Weight shifts to the front wheel, and on steep ground the bike can start to pitch forward before the tyre gives up. The skill to brake late and evenly is not in the formula at all.",
      { heading: "Cornering: changing direction" },
      "To follow a curve, a bike has to be pushed towards the inside of it.",
      {
        calculation: {
          formula: "F = mv² / r",
          given: "Sideways force at 20 km/h in a corner with a 5 m radius",
          lighter: "512 N",
          heavier: "698 N",
          difference: "36.1% more force for the heavier system",
        },
      },
      "So the heavier rider needs more force for the same line. Does the lighter one corner faster, then? Not by this argument. The extra load gives the tyres more to work with too, and in the ideal model both let go at the same speed.",
      { figure: "cornering" },
      "What separates riders lies outside that model:",
      {
        list: [
          {
            term: "Tyres",
            text: "Grip generally grows a little more slowly than load, so doubling the load does not quite double the grip. Pressure, casing and compound shift the result.",
          },
          {
            term: "Load",
            text: "Where the mass sits, and how the rider moves it between the wheels, decides which tyre has grip to spare.",
          },
          {
            term: "Line changes",
            text: "Flicking a bike from one side to the other means moving mass quickly. More of it asks for more strength.",
          },
          {
            term: "Ground",
            text: "Berms, ruts, roots and mud can support a tyre or take its grip away within a metre.",
          },
        ],
      },
      "Champéry and Val di Sole, with its average gradient of 22% and stretches of 40%, are full of such moments. They reward a rider who can place the bike exactly. We know of no data showing that they favour a particular body weight.",
      { heading: "The verdict: is there an ideal rider weight?" },
      "No single number, no. More mass can help where speeds are high and air drag dominates. The same mass brings more energy to control under braking and more inertia whenever speed or direction has to change.",
      "**The result comes from everything at once:** mass and where it sits, aerodynamics, grip, strength and power, suspension and tyres, technique, and the track itself. Our simulations isolate one mechanism at a time. They cannot tell you who wins a race, and they are no reason to chase a different body weight.",
      {
        statement: "Mass is a tool. The track decides how useful it is.",
      },
    ],
    sources: [
      {
        label: "OpenStax University Physics: Drag force and terminal speed",
        url: "https://openstax.org/books/university-physics-volume-1/pages/6-4-drag-force-and-terminal-speed",
      },
      {
        label: "OpenStax University Physics: Friction",
        url: "https://openstax.org/books/university-physics-volume-1/pages/6-2-friction",
      },
      {
        label: "OpenStax University Physics: Centripetal force",
        url: "https://openstax.org/books/university-physics-volume-1/pages/6-3-centripetal-force",
      },
      {
        label: "OpenStax University Physics: Kinetic energy",
        url: "https://openstax.org/books/university-physics-volume-1/pages/7-2-kinetic-energy",
      },
      {
        label: "OpenStax University Physics: Linear momentum",
        url: "https://openstax.org/books/university-physics-volume-1/pages/9-1-linear-momentum",
      },
      {
        label:
          "Martin et al. (1998): Validation of a mathematical model for road cycling power",
        url: "https://doi.org/10.1123/jab.14.3.276",
      },
      {
        label:
          "Bertucci et al. (2013): Aerodynamic and rolling resistances in mountain-bike field conditions",
        url: "https://doi.org/10.1080/02640414.2013.792945",
      },
      {
        label: "Velo: Technical FAQ on weight, gravity and coasting downhill",
        url: "https://velo.outsideonline.com/gear/technical-faq-weight-gravity-coasting-downhill/",
      },
      {
        label: "Wikipedia: Tire load sensitivity",
        url: "https://en.wikipedia.org/wiki/Tire_load_sensitivity",
      },
      {
        label: "UCI Mountain Bike World Series: Venue focus, Leogang",
        url: "https://www.ucimtbworldseries.com/news/2024-venue-focus-saalfelden-leogang-salzburgerland-austria",
      },
      {
        label:
          "BIKE Magazin: Top 5 World Cup tracks, with Champéry, Val di Sole and Fort William",
        url: "https://www.bike-magazin.de/en/tours/tour-tips/awesome-slopes-top-5-world-cup-tracks/",
      },
      {
        label: "Val di Sole Bikeland: The downhill track in figures",
        url: "https://valdisolebikeland.com/en/uci-mountain-bike-world-cup-2017/downhill-dhi",
      },
      {
        label: "Zeno, from Dirt: New Fort William Motorway section",
        url: "https://zenocycleparts.com/blogs/news-dirt/new-fort-william-wc-motorway-section",
      },
    ],
  },
  {
    slug: "suspension-setup-explained",
    category: "Tech & Science",
    publishedOn: "2026-12-22",
    title: "Suspension Setup Explained",
    description:
      "Air, Coil, Compression, Rebound & the Science Behind a Perfect Setup.",
    cover: {
      src: suspensionCover,
      srcSet: `${suspensionCover480} 480w, ${suspensionCover1000} 1000w, ${suspensionCover} 1672w`,
      alt: "Cutaway drawing of a suspension fork beside a coil shock, titled Suspension Setup Explained, with the air spring, compression and rebound labelled and insets of volume tokens and an MRP Ramp Control knob",
      credit:
        "Graphic: Race Trace MTB. Schematic: in most forks the positive chamber sits above the negative one, as in the figure below.",
      placeholder: "Suspension fork cutaway and coil shock",
    },
    body: [
      "Matt Walker once said that most people would dislike riding the Saracen Walker raced at World Cups: far too stiff, far too fast in rebound. Yet the same bike was built to go downhill quicker than almost anything else. **To see why both can be true, you need to know what each part of the suspension does.**",
      { heading: "How suspension actually works" },
      "Every fork and shock does two jobs. The spring stores energy: push it in and it pushes back, harder the further it goes. The damper gets rid of energy: it forces oil through small openings and turns motion into heat.",
      "**The spring responds to position, the damper to speed.** Hold a fork still halfway through its travel and only the spring resists you. Closing the compression dial does not make the spring stiffer. It makes the fork slower to move, and the fork still settles at the same height once you stop pushing, apart from friction.",
      { heading: "Air vs coil springs" },
      "A steel coil is close to linear: each millimetre adds the same force. An air spring is progressive. Squeezing a fixed amount of air into less and less space makes every millimetre harder than the last.",
      { figure: "spring-curves" },
      {
        list: [
          {
            term: "Coil",
            text: "Fewer seals mean less friction, so the wheel starts moving more easily and the support is even through the stroke. It is heavier, and a big change in stiffness means buying another spring. Common in downhill, where consistency on long, rough runs matters more than weight.",
          },
          {
            term: "Air",
            text: "Light, adjustable with a pump, and naturally resistant to bottoming out. More seals add friction. Suits anything from cross-country to downhill, and riders whose weight or terrain changes.",
          },
        ],
      },
      "At the back, the frame has a say too. Its leverage ratio, how far the wheel moves for each millimetre of shock stroke, usually changes through the travel. **A linear coil in a progressive frame can still feel progressive at the wheel.** The same coil in a linear frame may bottom out too easily.",
      { heading: "Positive and negative chambers" },
      "The positive chamber holds you up. On its own it would be hard to get moving, because the pressure is there before the travel begins. The negative chamber sits on the other side of the piston and pushes the opposite way, cancelling much of that force at the start.",
      { figure: "air-chambers" },
      "As the fork compresses, the negative chamber grows and its pressure fades. A larger one fades more slowly, so it helps for longer. That usually means a softer start, but also less support just after it, which riders often answer with more pressure.",
      "**Designs differ.** Many modern springs link the chambers through a small bypass near full extension, so you pump one valve and cycle the suspension to let them equalise. Some have separate valves. On some shocks the negative volume can be changed with spacers, and on many it is fixed.",
      { heading: "Sag, spring rate and preload" },
      "Sag is how much travel you use just by being on the bike. Wear your riding kit, stand in your normal position on level ground, settle the suspension, push the O-ring against the seal and step off gently. Divide the distance by the stroke of the shock, or by the travel of the fork.",
      {
        list: [
          {
            term: "Air",
            text: "Start from the maker's pressure chart for your weight. Add air for less sag, release it for more, and cycle the suspension after each change.",
          },
          {
            term: "Coil",
            text: "Spring rate, in lb/in or N/mm, is how much force each unit of travel adds. Choose it for your weight, frame and shock stroke, using the frame maker's calculator if there is one.",
          },
          {
            term: "Preload",
            text: "Turning the collar squeezes the spring before you sit on it. The bike rides higher, but the spring is no stiffer. It is for fine adjustment. RockShox allows at most five turns on its downhill coil shocks and then asks for a heavier spring.",
          },
        ],
      },
      "There is no ideal number. RockShox suggests 25–30% for those shocks, give or take 5%. Another frame, fork or discipline can call for something else, so begin with the bike maker's figure. **Sag tells you where the bike sits when nothing is happening.** It says nothing about how it copes with a rock garden.",
      { heading: "Progression, tokens and bottom-out" },
      "How can suspension be soft on small bumps and still survive a big landing? By getting much firmer near the end. Tokens, or volume spacers, take up room in the positive chamber. The same stroke then squeezes the air into proportionally less space, so the force climbs steeply late in the travel and hardly changes at the start.",
      "**If you sit too deep everywhere, the spring is too soft. If sag and mid-stroke feel right but you often hit the end hard, you need more progression.** The reverse holds as well: if sag is right and you never get near full travel, take a token out.",
      "MRP's Ramp Control gets there by another route. Instead of filling space, it puts an adjustable valve between the main air chamber and a second one. In a slow stroke air has time to pass, and both chambers share the squeeze. In a fast one the valve holds it back, and the main chamber ramps up as if it were smaller. **A token changes the volume for every stroke; the valve's effect depends on how fast the fork moves.** MRP says its 16 clicks cover up to four spacers' worth of support.",
      { figure: "end-stroke" },
      "Some shocks add a hydraulic bottom-out, an extra damping stage at the very end; on RockShox shocks that have it, it works in the last 20% of travel. Unlike a token, it absorbs energy instead of storing it, so there is less to push you back out.",
      { heading: "Compression damping: LSC and HSC" },
      {
        statement:
          "High and low speed describe how fast the damper shaft moves, not how fast you ride.",
      },
      "Hit a square kerb at walking pace and the shaft moves fast. Ride a smooth berm flat out and it moves slowly.",
      {
        list: [
          {
            term: "Low-speed (LSC)",
            text: "Controls slow movements: braking, pumping, leaning into a berm, shifting your weight. More of it slows the dive and gives you something to push against.",
          },
          {
            term: "High-speed (HSC)",
            text: "Controls quick movements: square edges, roots, hard landings. More of it helps to resist harsh use of the travel.",
          },
        ],
      },
      "Too much of either and the wheel cannot move out of the way in time. The bump goes into the bike and your hands, the tyre skips, and travel you paid for stays unused.",
      { heading: "Rebound damping: LSR and HSR" },
      "A compressed spring wants to give everything back at once. Rebound damping controls that return. Many products have one dial. Where there are two, low-speed rebound mostly shapes slow returns, from small bumps and shifts in body position, while high-speed rebound governs the fast return from deep in the travel, where the spring pushes hardest.",
      "**Too slow, and the wheel is still on its way back when the next bump arrives.** Each hit starts deeper than the last. This is packing. It feels harsh, so it is easily mistaken for a spring or compression that is too firm. Too fast, and the bike springs back uncontrolled, the tyre loses contact and the rider gets kicked.",
      { figure: "damping" },
      "Rebound always belongs to a spring. More pressure or a heavier coil pushes back harder and needs more damping for the same return speed. Check it again after every big change to the spring.",
      { heading: "Front and rear balance" },
      "Fork and shock set the bike's geometry together. Under braking, weight moves forward: the fork dives, the rear extends, and the head angle steepens. In a hard compression both ends sink and the bottom bracket drops. The geometry you ride is this dynamic one, not the one in the chart.",
      "A fork that is too soft for the rear pitches you forward on steep ground and into corners. A rear that is too soft makes the front light and vague, slow to bite on turn-in. **Balance means both ends react in proportion, so the bike stays predictable.** It does not mean equal sag. Many bikes are meant to run more at the back.",
      { heading: "Pro vs amateur: why World Cup suspension feels so stiff" },
      "In an interview published in May 2024, Walker described a race setup for Fort William: 93 psi and five tokens in a Fox 40, a 525 lb spring on a Fox DHX shock, and the second-firmest of five compression tunes offered by Fox, for a rider of 78 kg. An average rider, in Walker's words, would find it “way too stiff and way too fast in rebound”.",
      "That was one rider's setup at one point in time, not a current setting and not a recipe. The reasons behind it are what is worth copying.",
      {
        list: [
          {
            term: "Speed multiplies loads",
            text: "Through the same dip, the extra force pressing the bike down grows with the square of speed. Go twice as fast and it is four times as large. Rocks arrive faster too, and so the shaft moves faster. A spring that feels like wood in the car park may use all its travel in a race run.",
          },
          {
            term: "Support before comfort",
            text: "Racers brake later, pump harder and change direction faster. They need a platform that does not collapse under them and a bike that keeps its ride height and geometry. Control, grip, predictability and the clock count for more than comfort.",
          },
          {
            term: "Recovery",
            text: "Walker's explanation for the fast rebound was that the bike hits holes so quickly that the suspension has to recover in time. A firm spring also pushes back harder, so the same dial setting returns faster. Fast is still not a rule: too little control costs grip at any level.",
          },
        ],
      },
      { figure: "setup-under-load" },
      "Start with the recreational rider. In the dip the firmer bike uses only about a quarter of its travel, so the softer one is the nicer place to be. Then switch to the racer. The settings have not changed, but the softer bike now runs out of travel in the dip, while the firmer one has some left for the rocks right after it.",
      "“Stiff” can also mean different things. **A higher spring rate holds the bike up everywhere. More compression damping resists only while the shaft is moving. More progression acts late in the stroke.** Two racers can both have a firm bike and share none of these settings. Not everyone runs the highest pressure or closes the dials, either, because a wheel that cannot follow the ground is slow.",
      "The setup also changes with the track. Walker's team used a flip chip at the shock mount for more mid-stroke support at Fort William, where carrying speed counts, and went the other way for steep, holed Val di Sole. Telemetry recorded how the suspension moved in practice and even in qualifying, the first full effort of the weekend. **But it was read alongside what the rider felt.** Teams compare settings on the same sections, and the choice comes down to the rider's confidence and the time.",
      {
        statement:
          "Pros do not run their suspension as stiff as possible. They match it to the loads they actually create.",
      },
      "This is why copying the numbers does not work. You have another weight, speed and technique, and a frame with different kinematics. The damper may be tuned inside in ways no dial shows. Even between two forks on sale, the same psi or the same number of clicks can mean something entirely different.",
      { heading: "How to set up your suspension" },
      {
        list: [
          {
            term: "1. Spring and sag",
            text: "Set the maker's starting pressure or spring rate, with the compression dials open. Check sag front and rear.",
          },
          {
            term: "2. Progression",
            text: "Ride something typical. Reach full travel only on the biggest hits. Adjust tokens only once the spring is right.",
          },
          {
            term: "3. Rebound",
            text: "Start from the maker's setting. Go as fast as you can while the bike still feels controlled, then check it on repeated bumps.",
          },
          {
            term: "4. Compression",
            text: "Add a click or two at a time, only as much as you need for support.",
          },
          {
            term: "5. Balance",
            text: "Brake, corner and pump. Neither end should dive or sink much before the other.",
          },
          {
            term: "6. Test",
            text: "Repeat one short section you know well, at the same pace, and change one thing at a time.",
          },
          {
            term: "7. Write it down",
            text: "Note pressures, tokens, clicks and conditions, so that you can always go back.",
          },
        ],
      },
      "This order works because each step depends on the one before it. It is a practical method, not a law, and your product's manual comes first.",
      { heading: "Common setup mistakes" },
      {
        list: [
          {
            term: "Rebound too slow",
            text: "It feels calm in the car park and packs down on the trail.",
          },
          {
            term: "Too much compression",
            text: "Harsh hands, skipping tyres, unused travel.",
          },
          {
            term: "Pressure too low",
            text: "Plush at first, but the bike rides deep and has little travel left when it matters.",
          },
          {
            term: "Wrong spring rate",
            text: "Preload and damping can hide it for a while. They cannot replace the right spring.",
          },
          {
            term: "Tokens for everything",
            text: "They shape the end of the stroke. They do not fix sag or weak mid-stroke support.",
          },
          {
            term: "Several changes at once",
            text: "You will not know which one helped.",
          },
          {
            term: "A pro's settings",
            text: "Without that rider's speed, weight and bike, they are only numbers.",
          },
        ],
      },
      {
        statement:
          "A good setup is not the softest or the firmest. It is the one that suits the way you really ride.",
      },
    ],
    sources: [
      {
        label: "RockShox: Suspension fine tuning",
        url: "https://www.sram.com/en/rockshox/learn/suspension-fine-tuning",
      },
      {
        label: "RockShox: Downhill suspension guide, sag and preload",
        url: "https://www.sram.com/en/rockshox/learn/downhill-suspension-welcome-guide",
      },
      {
        label: "RockShox: DebonAir+ rear shock, air cans and volume tokens",
        url: "https://www.sram.com/en/rockshox/learn/shock-deep-dives/rear-shock-debonair",
      },
      {
        label: "RockShox: Hydraulic bottom out",
        url: "https://www.sram.com/en/rockshox/learn/shock-deep-dives/hydraulic-bottom-out",
      },
      {
        label: "Fox: GRIP2 damper explained, shaft speed and damping",
        url: "https://ca.ridefox.com/blogs/academy/fox-academy-video-series-grip2-damper-explained",
      },
      {
        label: "BikeRadar: Coil vs air shocks",
        url: "https://www.bikeradar.com/advice/buyers-guides/coil-vs-air",
      },
      {
        label: "MRP: Ramp Control V2 cartridge",
        url: "https://mrpbike.com/products/ramp-control-cartridge-for-rock-shox",
      },
      {
        label: "BikeRadar: MRP Ramp Control review, how the valve works",
        url: "https://www.bikeradar.com/reviews/components/forks/suspension-forks/mrp-ramp-control-cartridge-review",
      },
      {
        label:
          "Saracen: Matt Walker on Myst development and setup (BikeRadar interview, 13 May 2024)",
        url: "https://www.saracen.co.uk/blogs/news/matt-walker-on-myst-development-and-setup",
      },
      {
        label:
          "Pinkbike: Telemetry and suspension setup questions with World Cup techs",
        url: "https://www.pinkbike.com/news/questions-world-cup-suspension-setup.html",
      },
    ],
  },
  {
    slug: "high-pivot-explained",
    category: "Tech & Science",
    publishedOn: "2026-12-22",
    title: "High Pivot Explained",
    description: "How it works, what it changes, and why the hype?",
    cover: {
      src: highPivotCover,
      srcSet: `${highPivotCover480} 480w, ${highPivotCover1000} 1000w, ${highPivotCover} 1672w`,
      alt: "Line drawing of a high-pivot downhill bike's rear end, titled High Pivot Explained, with the main pivot and the idler pulley labelled and two axle paths compared",
      credit: "Graphic: Race Trace MTB",
      placeholder: "High-pivot rear suspension",
    },
    body: [
      "A high-pivot bike is easy to spot: the swingarm meets the frame well above the chainring, and the chain takes a detour over an extra pulley. **Both follow from one idea: when the wheel hits something hard, let it move back as well as up.**",
      { heading: "Why the hype?" },
      "The idea is not new. Balfa and Brooklyn Machine Works built high-pivot downhill bikes in the early 2000s. The current wave followed Amaury Pierron's 2018 World Cup season on the Commencal Supreme, and Norco, GT and Trek soon had high-pivot race bikes of their own.",
      "**The promise suits downhill: a rear wheel that gets out of the way of rocks and roots, without the chain tugging at the pedals.** Single-ring drivetrains helped too, because without a front derailleur there is room for a pivot and a pulley above the chainring.",
      { heading: "What is high pivot?" },
      "The main pivot is the point where the rear of the bike rotates around the front. On a conventional bike it sits close to the top of the chainring. **On a high-pivot bike it sits clearly above it, and well above the rear axle.**",
      "That height decides the axle path, the line the rear axle follows as the suspension compresses. On a single-pivot bike it is part of a circle around the pivot. While the axle is below the pivot, it moves up and back. Once it rises past the pivot, it starts to come forward. **A higher pivot therefore gives more rearward movement and keeps it going for longer.** This is a rearward axle path.",
      { figure: "pivot-comparison" },
      "The movement is small, a few centimetres at most, and it differs between bikes. Cannondale's Jekyll moves its axle back by only 12 mm and brings it slightly forward again in the last third of the travel. Bikes with linkages rotate around a virtual point that shifts during the stroke, so pivot height alone does not describe them.",
      { heading: "How does it work?" },
      "Moving the wheel back has a cost. As the axle moves away from the cranks, the upper run of chain between cassette and chainring has to get longer. This is chain growth. The derailleur takes up the change in the lower run, but the upper run is the one you pedal with. **If the hub is engaged, the extra length can only come from the cranks, which are pulled backwards. That is pedal kickback.**",
      "A high pivot with an ordinary chain route would have a lot of it. **The idler pulley solves this by guiding the upper run over a point at or near the main pivot.** The axle turns around that same point, so the distance from cassette to idler barely changes, however far back the wheel goes.",
      { figure: "idler" },
      "An idler does not have to remove every trace of chain growth. Its exact position also sets how the bike responds to pedalling, so engineers often place it slightly away from the pivot and accept a few degrees of kickback. How much you would feel also depends on the gear, the wheel speed and whether the hub engages at all during the hit.",
      "Now add a rock. A square edge does not push the wheel straight up. It pushes from the point of contact towards the axle, up and back.",
      {
        statement:
          "The closer the axle path lies to that direction, the more of the push goes into compressing the suspension and the less into holding the bike back.",
      },
      { figure: "square-edge" },
      { heading: "What does it actually change?" },
      "Some of this is plain geometry. Some is potential that depends on the design:",
      {
        list: [
          {
            term: "Square edges",
            text: "The wheel has a little more time and room to climb an obstacle.",
          },
          {
            term: "Speed",
            text: "Less of the impact may act against the bike's direction of travel, so it can lose less speed on those hits. How much depends on the bike, the bump and the speed.",
          },
          {
            term: "A changing wheelbase",
            text: "The distance from cranks to rear axle grows as the wheel moves back, so the bike gets longer when it is deep in its travel.",
          },
          {
            term: "Calmer pedals",
            text: "With a well-placed idler, the suspension can work with less feedback through the chain.",
          },
          {
            term: "Chain noise",
            text: "The idler shortens the free length of the upper run, which can help keep it from slapping. It does not hold the whole chain tight. Guides, derailleur clutch and frame protection still decide how quiet a bike is.",
          },
        ],
      },
      { heading: "How does it feel on the trail?" },
      "Riders and testers often describe these bikes as calm, planted and good at carrying speed through broken ground. The mechanics offer an explanation: fewer hits feel like a wall, the pedals move less underfoot, and the rear of the bike lengthens just when things get rough.",
      "**These are impressions, not measurements.** Geometry, spring rate, damping, tyres and pressures shape them at least as much as pivot height. A well-sorted conventional bike can feel calm too.",
      { heading: "The trade-offs" },
      {
        list: [
          {
            term: "Drivetrain drag",
            text: "The chain bends around one more pulley under load. Cannondale told Flow Mountain Bike its tests showed less than 1% loss, while a Pinkbike power-meter comparison found around 2%. Pulley size, bearings, chain line and dirt all matter.",
          },
          {
            term: "Weight",
            text: "A longer chain, the idler and its mount add some mass, though the total depends on the frame.",
          },
          {
            term: "Maintenance",
            text: "The idler is a wear part, often specific to the brand, and needs cleaning and replacing like the rest of the drivetrain.",
          },
          {
            term: "Character",
            text: "A rear end that grows adds stability but can make tight turns harder work. Because its length changes with every compression, the rider's balance point moves too. That will not suit every rider or track.",
          },
        ],
      },
      { heading: "Is the hype justified?" },
      "Partly. The rearward axle path is real, the idler solves a real problem, and the combination suits fast, rough tracks. But a high pivot is a starting point, not a result. How far the axle moves, where the idler sits, how the shock is driven and how the bike is set up decide whether the idea pays off.",
      {
        statement:
          "A high pivot gives engineers a useful option. It does not make a bike faster by itself.",
      },
    ],
    sources: [
      {
        label:
          "BikeRadar: What is a high-pivot mountain bike? Axle path, chain growth, pros and cons",
        url: "https://www.bikeradar.com/advice/buyers-guides/what-is-a-high-pivot-mountain-bike",
      },
      {
        label:
          "Flow Mountain Bike: Is the high pivot hype justified? With engineers from Cannondale and GT",
        url: "https://flowmountainbike.com/features/high-pivot-suspension-hype/",
      },
      {
        label: "MBR: The pros and cons of idler designs",
        url: "https://www.mbr.co.uk/news/high-pivot-idler-designs-410105",
      },
      {
        label: "Trek: Session, high-pivot suspension and idler pulley",
        url: "https://www.trekbikes.com/gb/en_GB/session/",
      },
      {
        label: "Pinkbike: How much slower are idler bikes when climbing?",
        url: "https://www.pinkbike.com/news/tested-how-much-slower-are-idler-bikes-when-climbing.html",
      },
    ],
  },
];

/** The words of a story's blocks, for search and the reading time. */
export function newsText(body: NewsArticle["body"]) {
  return body
    .map((block) => {
      if (typeof block === "string") return block.replaceAll("**", "");
      if ("heading" in block) return block.heading;
      if ("statement" in block) return block.statement;
      if ("list" in block)
        return block.list.map(({ term, text }) => `${term}: ${text}`).join(" ");
      if ("calculation" in block) {
        const { given, lighter, heavier, difference } = block.calculation;
        return `${given}: ${lighter}, ${heavier}. ${difference}.`;
      }
      return "";
    })
    .join(" ");
}

/** Estimated reading time in whole minutes (200 words a minute, at least one). */
export function readingMinutes(
  article: Pick<NewsArticle, "body" | "description">,
) {
  const words = `${article.description} ${newsText(article.body)}`
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Host name of a source link, without "www.". */
export function sourceHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function findNewsArticle(slug: string | undefined) {
  return newsArticles.find((article) => article.slug === slug) ?? null;
}

/** One page of the listing (1-based, clamped to the available pages). */
export function newsPage(page: number, articles = newsArticles) {
  const totalPages = Math.max(1, Math.ceil(articles.length / NEWS_PAGE_SIZE));
  const current = Math.min(
    Math.max(Number.isInteger(page) ? page : 1, 1),
    totalPages,
  );
  const start = (current - 1) * NEWS_PAGE_SIZE;
  return {
    page: current,
    totalPages,
    items: articles.slice(start, start + NEWS_PAGE_SIZE),
  };
}

export const newsSorts = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "shortest", label: "Shortest read" },
  { value: "title", label: "Title A–Z" },
] as const;
export type NewsSort = (typeof newsSorts)[number]["value"];

export function parseNewsSort(value: string | null): NewsSort {
  return newsSorts.find((sort) => sort.value === value)?.value ?? "newest";
}

/** The known categories in a `?category=` value; anything else is ignored. */
export function parseNewsCategories(value: string | null): NewsCategory[] {
  const chosen = (value ?? "").split(",");
  return newsCategories.filter((category) => chosen.includes(category));
}

/**
 * Stories matching a free-text query (title, description, category and body, every word must
 * appear, case and accents ignored) and any of the chosen categories, in the chosen order.
 */
export function filterNews(
  {
    query = "",
    categories = [],
    sort = "newest",
  }: { query?: string; categories?: readonly NewsCategory[]; sort?: NewsSort },
  articles: readonly NewsArticle[] = newsArticles,
) {
  const fold = (text: string) =>
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const words = fold(query).split(/\s+/).filter(Boolean);
  const matches = articles.filter((article) => {
    if (categories.length > 0 && !categories.includes(article.category))
      return false;
    const text = fold(
      [
        article.title,
        article.description,
        article.category,
        newsText(article.body),
      ].join(" "),
    );
    return words.every((word) => text.includes(word));
  });
  const byDate = (a: NewsArticle, b: NewsArticle) =>
    b.publishedOn.localeCompare(a.publishedOn);
  return [...matches].sort((a, b) => {
    switch (sort) {
      case "oldest":
        return -byDate(a, b) || a.title.localeCompare(b.title);
      case "shortest":
        return readingMinutes(a) - readingMinutes(b) || byDate(a, b);
      case "title":
        return a.title.localeCompare(b.title);
      default:
        // Stories of one day keep the order of the list.
        return byDate(a, b);
    }
  });
}

/** The full stories told on the exhibit pages. Every date, place and time here comes from a source. */

export type LedgerRow = {
  /** The large mark on the left: a year or a place on the track. */
  mark: string;
  title: string;
  note?: string;
  /** A world title: its mark is gold. */
  gold?: boolean;
};

export type RiderDetails = {
  /** The first paragraph is set large. */
  story: readonly [string, ...string[]];
  career: readonly LedgerRow[];
};

export type RunDetails = {
  story: readonly [string, ...string[]];
  moments: readonly LedgerRow[];
  /** Winning time, then the riders behind it with their gaps in seconds. */
  time: string;
  chasers: readonly { name: string; nation: string; gap: number }[];
  nation: string;
};

export const riderDetails: Record<string, RiderDetails> = {
  "nicolas-vouilloz": {
    story: [
      "From 1992 to 1999 there was a downhill world championship every year, and every year Vouilloz left it with a gold medal.",
      "The first three were junior titles, won in Bromont, Métabief and Vail. In 1995 he moved up to the elites and simply carried on: Kirchzarten, Cairns, Château-d'Œx, Mont-Sainte-Anne, Åre. The run ended in 2000, and he answered it with two more titles.",
      "He then took his eye for a line to another sport. Racing rally cars, he won the Intercontinental Rally Challenge in 2008.",
    ],
    career: [
      {
        mark: "1992–94",
        title: "Three junior world titles in a row",
        note: "Bromont, Métabief and Vail",
        gold: true,
      },
      {
        mark: "1995–99",
        title: "Five elite world titles in a row",
        note: "Kirchzarten, Cairns, Château-d'Œx, Mont-Sainte-Anne and Åre",
        gold: true,
      },
      {
        mark: "2000",
        title: "World Cup overall",
        note: "After those of 1995, 1996, 1998 and 1999",
      },
      { mark: "2001", title: "World champion", note: "Vail", gold: true },
      {
        mark: "2002",
        title: "World champion for the tenth time",
        note: "Kaprun",
        gold: true,
      },
      {
        mark: "2008",
        title: "Intercontinental Rally Challenge champion",
        note: "In a Peugeot 207 S2000",
      },
    ],
  },
  "greg-minnaar": {
    story: [
      "Eighteen years lie between Minnaar's first elite world title and his last.",
      "He won the World Cup overall in 2001, 2005 and 2008, and the rainbow jersey in Lugano in 2003. Then came the late career that nobody else has had: world champion again in 2012, in 2013 on home soil in Pietermaritzburg, and once more in Val di Sole in 2021, at the age of 39.",
      "In 2024 he was still on the podium, third in the mud of Les Gets. He raced his last World Cup that October in Mont-Sainte-Anne, after 25 years at the top level.",
    ],
    career: [
      { mark: "2001", title: "World Cup overall" },
      { mark: "2003", title: "World champion", note: "Lugano", gold: true },
      { mark: "2005", title: "World Cup overall" },
      { mark: "2008", title: "World Cup overall" },
      { mark: "2012", title: "World champion", note: "Leogang", gold: true },
      {
        mark: "2013",
        title: "World champion at home",
        note: "Pietermaritzburg, South Africa",
        gold: true,
      },
      {
        mark: "2021",
        title: "World champion at 39",
        note: "Val di Sole",
        gold: true,
      },
      {
        mark: "2024",
        title: "Last World Cup race",
        note: "Mont-Sainte-Anne",
      },
    ],
  },
  "sam-hill": {
    story: [
      "Most of the field clipped in. Hill rode flat pedals, and still won the world championships five times.",
      "The first two were junior titles, in Kaprun and Lugano. As an elite he won in Rotorua in 2006 and in Fort William a year later, then took a third title in Mont-Sainte-Anne in 2010. The World Cup overall was his in 2007 and 2009.",
      "When he turned to enduro, he did it again: three Enduro World Series titles in three seasons.",
    ],
    career: [
      {
        mark: "2002–03",
        title: "Two junior world titles",
        note: "Kaprun and Lugano",
        gold: true,
      },
      { mark: "2006", title: "World champion", note: "Rotorua", gold: true },
      {
        mark: "2007",
        title: "World champion and World Cup overall",
        note: "Fort William",
        gold: true,
      },
      {
        mark: "2008",
        title: "Third at the World Championships",
        note: "Val di Sole",
      },
      { mark: "2009", title: "World Cup overall" },
      {
        mark: "2010",
        title: "World champion",
        note: "Mont-Sainte-Anne",
        gold: true,
      },
      {
        mark: "2017–19",
        title: "Three Enduro World Series titles in a row",
      },
    ],
  },
  "gee-atherton": {
    story: [
      "Two world titles were not the limit. Atherton kept asking how far a downhill bike can be taken, and went to find out.",
      "He won his first World Cup at 19, the rainbow jersey in 2008 and the World Cup overall in 2010. In Hafjell in 2014, six years after the first title, he was world champion again.",
      "Then came the film projects: The Ridgeline, The Slate Line, The Knife Edge. They follow him down narrow, exposed ridges where the riding is extremely demanding and a mistake means a fall down the mountain. In 2021, filming The Knife Edge, he had that fall and was badly hurt. He came back to the ridge, and later took the series to the Dolomites.",
    ],
    career: [
      {
        mark: "2004",
        title: "First World Cup win, at 19",
        note: "Schladming",
      },
      {
        mark: "2008",
        title: "World champion",
        note: "Val di Sole",
        gold: true,
      },
      {
        mark: "2010",
        title: "World Cup overall",
        note: "Won in Fort William, Champéry and Windham",
      },
      {
        mark: "2012",
        title: "Second at the World Championships",
        note: "Leogang",
      },
      {
        mark: "2013",
        title: "Second in the World Cup overall",
        note: "Won in Fort William and Val di Sole",
      },
      { mark: "2014", title: "World champion", note: "Hafjell", gold: true },
      {
        mark: "2021",
        title: "The Knife Edge",
        note: "A heavy fall from an exposed ridge",
      },
      {
        mark: "2022",
        title: "The Ridgeline II",
        note: "Back on the ridge",
      },
    ],
  },
  "fabien-barel": {
    story: [
      "Barel won his first elite world title in Les Gets in 2004, in front of a French crowd.",
      "He had been junior world champion in Mont-Sainte-Anne in 1998 and had taken bronze in Lugano in 2003. A year after Les Gets he defended the jersey in Livigno, and in 2007 he was second in Fort William.",
      "He retired from downhill in 2011 and started again in enduro, where he raced for Canyon until the last round of 2015. In 2023 he won the first round of the new E-Enduro World Cup.",
    ],
    career: [
      {
        mark: "1998",
        title: "Junior world champion",
        note: "Mont-Sainte-Anne",
        gold: true,
      },
      {
        mark: "2003",
        title: "Third at the World Championships",
        note: "Lugano",
      },
      {
        mark: "2004",
        title: "World champion at home",
        note: "Les Gets, France",
        gold: true,
      },
      { mark: "2005", title: "World champion", note: "Livigno", gold: true },
      {
        mark: "2007",
        title: "Second at the World Championships",
        note: "Fort William",
      },
      { mark: "2011", title: "Retires from downhill" },
      { mark: "2013", title: "Joins Canyon's enduro team" },
      { mark: "2023", title: "Wins the first E-Enduro World Cup round" },
    ],
  },
  "stevie-smith": {
    story: [
      "The 2013 World Cup came down to its last race, in Leogang. Smith won it, and the overall with it.",
      "He grew up in Cassidy, British Columbia, and took silver at the World Championships in Mont-Sainte-Anne in 2010, at 20. Bronze followed in Leogang in 2012. A year later he won in Hafjell and arrived at the final round still chasing Gee Atherton.",
      "No Canadian had won the downhill World Cup before. Smith died in May 2016 after a motorcycle accident, aged 26. When Jackson Goldstone became world champion in 2025, he dedicated the title to him.",
    ],
    career: [
      {
        mark: "2010",
        title: "Second at the World Championships",
        note: "Mont-Sainte-Anne, Canada",
      },
      {
        mark: "2012",
        title: "Third at the World Championships",
        note: "Leogang",
      },
      {
        mark: "2013",
        title: "World Cup overall, the first for Canada",
        note: "Won in Hafjell and in the final in Leogang",
      },
    ],
  },
  "rachel-atherton": {
    story: [
      "In 2016 there were seven World Cup rounds. Atherton won all seven, and the World Championships too.",
      "That June she became the first woman to win ten rounds in a row, passing the record of Anne-Caroline Chausson. No one had finished a World Cup downhill season unbeaten before.",
      "It was the middle of a longer reign: five world titles and six World Cup overalls, both between 2008 and 2018. In 2023 she came back to the World Cup in Lenzerheide and won there, for a 40th time.",
    ],
    career: [
      {
        mark: "2008",
        title: "World champion and World Cup overall",
        note: "Val di Sole",
        gold: true,
      },
      { mark: "2012", title: "World Cup overall" },
      {
        mark: "2013",
        title: "World champion and World Cup overall",
        note: "Pietermaritzburg",
        gold: true,
      },
      {
        mark: "2015",
        title: "World champion and World Cup overall",
        note: "Vallnord",
        gold: true,
      },
      {
        mark: "2016",
        title: "World champion, unbeaten in the World Cup",
        note: "Val di Sole",
        gold: true,
      },
      {
        mark: "2018",
        title: "World champion and a sixth World Cup overall",
        note: "Lenzerheide",
        gold: true,
      },
      { mark: "2023", title: "The 40th World Cup win", note: "Lenzerheide" },
    ],
  },
  "anne-caroline-chausson": {
    story: [
      "From 1996 to 2003 the elite women's downhill world championship had one winner.",
      "Chausson, born in Dijon in 1977, had already been junior world champion three times. In 1995 her junior time was faster than that of the elite winner. A year later she joined the elites and won eight titles in a row, then a ninth in Livigno in 2005.",
      "Downhill was not enough. She was world champion twice in dual and twice in four-cross, which makes thirteen elite titles. In 2008 she returned to BMX and in Beijing won the first Olympic women's race the sport had ever held. After that she went back to mountain bikes, this time to race enduro.",
    ],
    career: [
      {
        mark: "1993–95",
        title: "Three junior world titles in a row",
        note: "Métabief, Vail and Kirchzarten",
        gold: true,
      },
      {
        mark: "1996–2003",
        title: "Eight elite world titles in a row",
        note: "Cairns, Château-d'Œx, Mont-Sainte-Anne, Åre, Sierra Nevada, Vail, Kaprun and Lugano",
        gold: true,
      },
      {
        mark: "1998–2002",
        title: "Five World Cup overalls in a row",
      },
      {
        mark: "2000–03",
        title: "Four more world titles, in dual and four-cross",
        note: "Sierra Nevada, Vail, Kaprun and Lugano",
        gold: true,
      },
      {
        mark: "2005",
        title: "World champion for the ninth time",
        note: "Livigno",
        gold: true,
      },
      { mark: "2008", title: "Olympic champion in BMX", note: "Beijing" },
      { mark: "2012", title: "Wins the Trans-Provence enduro" },
    ],
  },
};

export const runDetails: Record<string, RunDetails> = {
  "danny-hart-champery-2011": {
    story: [
      "It rained so hard that Hart saw a river running down the track. He decided to ride in it.",
      "Champéry is steep enough when it is dry. On the day of the 2011 final it was wet mud under torrential rain. Hart slid, caught it, and gained time at every split.",
      "Near the bottom he still found room to style a few jumps. The next rider finished more than eleven seconds behind him.",
    ],
    moments: [
      {
        mark: "Start",
        title: "Rain and a river",
        note: "Hart opens the group of the last four riders and follows the water down.",
      },
      { mark: "First split", title: "Four seconds up" },
      {
        mark: "Between",
        title: "The bike slides sideways",
        note: "He keeps it upright and stays on the pace.",
      },
      { mark: "Second split", title: "Nine seconds up" },
      {
        mark: "Finish",
        title: "World champion by 11.699 seconds",
        note: "After a few styled jumps on the way in.",
        gold: true,
      },
    ],
    time: "3:41.989",
    nation: "Great Britain",
    chasers: [
      { name: "Damien Spagnolo", nation: "France", gap: 11.699 },
      { name: "Samuel Blenkinsop", nation: "New Zealand", gap: 12.993 },
    ],
  },
  "amaury-pierron-les-gets-2024": {
    story: [
      "Six and a half seconds is a long time in a World Cup final. Pierron won Les Gets by that much, in the rain.",
      "The conditions were extreme. The weather had already cancelled the junior finals, and heavy rain left the elites with a soaked, slippery track that kept throwing riders to the ground.",
      "Pierron was the last but one to start, when the hill was at its worst. He was ahead early and made no mistakes, in front of the crowd that wanted it most.",
    ],
    moments: [
      {
        mark: "Before",
        title: "The junior finals are cancelled",
        note: "The elites race in extreme conditions.",
      },
      {
        mark: "Start",
        title: "Last but one on the hill",
      },
      { mark: "On track", title: "Ahead early, and without a mistake" },
      {
        mark: "Finish",
        title: "First by 6.498 seconds",
        note: "The next two riders are 0.213 seconds apart.",
      },
    ],
    time: "3:43.976",
    nation: "France",
    chasers: [
      { name: "Andreas Kolb", nation: "Austria", gap: 6.498 },
      { name: "Greg Minnaar", nation: "South Africa", gap: 6.711 },
    ],
  },
  "jackson-goldstone-champery-2025": {
    story: [
      "A perfect run, on the day it mattered most. Champéry again, fourteen years after Danny Hart, but this time dry and fast.",
      "Henri Kiefer, 20 years old, had sat in the leader's seat for more than an hour and a half. Goldstone, the fastest in qualifying, was one of the few left at the top who could move him.",
      "He led at every split but the second, in a run without a flaw. Across the grass, he said, it felt like holding on to a wild horse. He held on, won his first elite world title and dedicated it to Stevie Smith.",
    ],
    moments: [
      { mark: "Qualifying", title: "The fastest time" },
      {
        mark: "Waiting",
        title: "Kiefer leads for over 90 minutes",
        note: "Loïc Bruni, leader of the World Cup, crashes out.",
      },
      {
        mark: "On track",
        title: "Ahead at every split but the second",
      },
      {
        mark: "Finish",
        title: "World champion by 1.946 seconds",
        note: "His first title among the elites.",
        gold: true,
      },
    ],
    time: "2:54.153",
    nation: "Canada",
    chasers: [
      { name: "Henri Kiefer", nation: "Germany", gap: 1.946 },
      { name: "Ronan Dunne", nation: "Ireland", gap: 1.993 },
    ],
  },
  "aaron-gwin-leogang-2015": {
    story: [
      "They call it the chainless run. The last rider of the day left the gate, and his chain was gone.",
      "Connor Fearon was in the lead, on course for his first World Cup win. Gwin looked down, understood what had happened, and had the whole of Leogang in front of him without a way to pedal.",
      "All that was left was the hill, so he pumped the ground for speed. At the bottom he was ahead by less than half a tenth of a second.",
    ],
    moments: [
      {
        mark: "Before",
        title: "Fearon leads with 3:34.399",
        note: "Only Gwin is still to come.",
      },
      {
        mark: "Start",
        title: "The chain snaps",
        note: "It gives way under the first push out of the gate.",
      },
      {
        mark: "On track",
        title: "No pedalling, all the way down",
      },
      { mark: "Finish", title: "First by 0.045 seconds" },
    ],
    time: "3:34.354",
    nation: "United States",
    chasers: [
      { name: "Connor Fearon", nation: "Australia", gap: 0.045 },
      { name: "Rémi Thirion", nation: "France", gap: 1.33 },
    ],
  },
  "loic-bruni-les-gets-2022": {
    story: [
      "The last four riders of the 2022 World Championships were all French, and so was the hill.",
      "Bruni went first of the four. He made most of his advantage in the second sector and at one point was almost four seconds up. Then he had to stand at the bottom and watch his own teammates try to take it from him.",
      "Benoît Coulanges, Loris Vergier and Amaury Pierron came down one after another. None of them could. It was Bruni's fifth elite title, and the podium was entirely French.",
    ],
    moments: [
      {
        mark: "Start",
        title: "First of the last four",
        note: "Coulanges, Vergier and Pierron wait behind him.",
      },
      {
        mark: "Second sector",
        title: "Where the race is won",
        note: "At one point he is almost four seconds up.",
      },
      { mark: "Finish", title: "3:20.47, with three riders to come" },
      {
        mark: "After",
        title: "World champion for the fifth time",
        note: "Pierron comes closest, 2.58 seconds behind.",
        gold: true,
      },
    ],
    time: "3:20.47",
    nation: "France",
    chasers: [
      { name: "Amaury Pierron", nation: "France", gap: 2.58 },
      { name: "Loris Vergier", nation: "France", gap: 3.386 },
    ],
  },
};

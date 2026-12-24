export const aboutSections = [
  {
    index: "00",
    title: "About Project",
    paragraphs: [
      "Race Trace MTB is an independent analytics project for UCI downhill racing. It combines race results, sector times, rider ratings, standings, comparisons, and performance trends in one place. Metrics such as Pace, Consistency, Rating, and Confidence help show not only where a rider finished, but how fast, repeatable, and reliable their performance was.",
      "The project is unofficial and is not affiliated with or endorsed by the UCI.",
    ],
  },
  {
    index: "01",
    title: "Pace Parameter",
    paragraphs: [
      "Pace shows how fast a rider is compared with the rest of the field.",
      "The score is based mainly on sector times, gaps to the field, and position on each section of the track. Strong sectors and speed shown in the most important sessions—especially the final—have the greatest impact, while a dominant win can add a small bonus.",
      "The algorithm also considers route coverage and can distinguish a normally weak sector from a clear incident, such as a crash. Useful sectors after an incident may still count. Final position does not directly increase Pace—the score is driven primarily by actual speed.",
      "Pace describes the speed shown in recorded runs, not how fast a rider could go in ideal conditions. Riders in the same session can face different weather or track conditions. A gap does not, by itself, reveal its cause.",
    ],
  },
  {
    index: "02",
    title: "Consistency Parameter",
    paragraphs: [
      "Consistency measures sporting reliability and repeatability in the recorded results. A rider can be consistent without regularly finishing near the front.",
      "The score is driven mainly by incident frequency and how regularly the rider reaches the final. Repeated incidents and missed finals reduce Consistency progressively, while one isolated mistake has a limited effect. Direct Q1 qualification provides a small advantage over advancing through Q2.",
      "Position repeatability provides the remaining signal and is measured relative to field size. Finals carry most of its weight, so stable final results matter much more than variation in qualifying or seeding.",
    ],
  },
  {
    index: "03",
    title: "Rating — Observed Race Performance",
    paragraphs: [
      "Rating measures the downhill race performance a rider actually delivered in the selected results. It does not rate innate ability, career greatness, or potential, and it is not a prediction of the next race. When you select a past period, Rating describes performance in that period, not the rider’s form today.",
      "Age, body weight, riding style, bike setup, and injury status are not direct inputs to Rating. They can affect what happens on track, but the model evaluates the recorded performance as delivered. It does not estimate what the rider would have achieved with a different setup, on a different track, or at full health.",
      "When all three components are available, Rating combines Pace (70%), Consistency (15%), and Result Score (15%). Result Score uses official finishing positions and gives the largest separation near the top of the field. Read Rating alongside the selected filters and Confidence, especially when only a few runs are available.",
      "Competition class changes the relative impact of results when different classes are included together. The result rewards outright speed first, then adjusts it for sporting reliability and the ability to convert performance into strong finishes.",
    ],
  },
  {
    index: "04",
    title: "Confidence Parameter",
    paragraphs: [
      "Confidence shows how reliable a rider’s Pace score is based on the amount and quality of available data.",
      "The score considers the number of valid sectors, track coverage, field size, and how many representative sessions the rider has completed. Finals provide stronger evidence than qualifying, while partial runs, incidents, and limited data reduce the result.",
      "Confidence does not measure speed or success and does not raise or lower Pace, Consistency, or Rating. A rider can have high Pace with low Confidence when the sample is small, while a slower rider can have high Confidence when many complete runs support the result.",
    ],
  },
  {
    index: "05",
    title: "Rider Cards",
    paragraphs: [
      "Rider Cards are profiles of individual riders. Open one from the rider’s photo on their profile page. Card ratings are an editorial assessment of a rider’s style and abilities, set by hand. They are not calculated from timing data like Pace, Consistency, or Rating, and they do not change when results filters change.",
      "Overall (OVR, 0–100) is the rider’s general level and sets the card tier. Skills (1–5 stars, in half-star increments) shows how rich and versatile the rider’s skill set is.",
      "Speed is raw pace on the bike: how fast a rider can go flat out. Technique covers line choice and handling on steep, rough, and technical terrain. Composure is calmness under pressure: staying clean in a final, after a mistake, or as the last rider down. Racecraft is race intelligence: reading the track, choosing when to push, and managing a weekend from practice to the final.",
      "Aggression is how hard the rider attacks the track and how much risk they take. Physicality is strength and endurance: holding a fast pace to the bottom and absorbing big hits. All six ratings use a 0–100 scale.",
      "The tier depends on Overall. Blue sapphire cards are below 90, red ruby cards cover 90 to 94, and violet legend cards start at 95. Higher tiers get richer frames, and the background becomes more spectacular as Overall rises. Each rider’s background pattern is unique and stays the same on every visit.",
      "The current world champion gets a special white-gold marble card with the UCI rainbow, whatever their Overall. The current champion is the winner of the final at the most recent World Championships in the rider’s category. The current World Cup overall winner gets a gold-violet card: the violet card with a gold frame and a violet sash trimmed in gold. It goes to the winner of the latest completed World Cup in the rider’s category; the world champion’s card comes first if a rider holds both titles.",
    ],
  },
  {
    index: "06",
    title: "Development",
    paragraphs: [
      "Race Trace MTB is built and maintained by one developer responsible for the entire product—from collecting and structuring race data to designing the interface and developing the performance models.",
      "The project grew from a long-standing interest in downhill racing and a desire to turn complex timing information into something clear, useful, and enjoyable to explore.",
    ],
  },
] as const;

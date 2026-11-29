// Story beats for "Paul: One Man. 14,000 km." Country names match world-atlas (Natural Earth).
//
// Sources: Acts 7–28 and 2 Corinthians 11:24–25. Routes run between the towns Acts names, along
// the Roman roads and mountain passes on land and the sea lanes at sea (traced approximately),
// and the KM counter measures along them. Where Acts names only a
// region (Galatia and Phrygia, Acts 18:23; Macedonia, Acts 20:1–3), the route visits its known
// churches. The 14-day drift from Crete to Malta is shown as a dashed line: Acts gives no track.

export type LonLat = [number, number];
export type Place = { name: string; at: LonLat; side?: "left" | "right" };
export type View = { lon: number; lat: number; radius: number }; // radius = globe radius in px

export const P = {
  jerusalem: [35.23, 31.78],
  damascus: [36.29, 33.51],
  tarsus: [34.89, 36.92],
  antioch: [36.16, 36.2],
  seleucia: [35.93, 36.12],
  salamis: [33.9, 35.18],
  paphos: [32.41, 34.76],
  perga: [30.85, 36.96],
  pisidia: [31.19, 38.31], // Pisidian Antioch
  iconium: [32.49, 37.87],
  lystra: [32.36, 37.58],
  derbe: [33.36, 37.35],
  attalia: [30.7, 36.88],
  troas: [26.16, 39.75],
  neapolis: [24.41, 40.94],
  philippi: [24.29, 41.01],
  thessalonica: [22.94, 40.64],
  berea: [22.2, 40.52],
  athens: [23.73, 37.98],
  corinth: [22.88, 37.91],
  cenchreae: [22.99, 37.88],
  ephesus: [27.34, 37.94],
  caesarea: [34.89, 32.5],
  galatia: [32.85, 39.93], // the region (Acts 18:23), near Ancyra
  assos: [26.34, 39.49],
  mitylene: [26.55, 39.11],
  miletus: [27.28, 37.53],
  cos: [27.29, 36.89],
  rhodes: [28.22, 36.44],
  patara: [29.32, 36.26],
  tyre: [35.2, 33.27],
  ptolemais: [35.07, 32.92],
  sidon: [35.37, 33.56],
  myra: [29.98, 36.26],
  cnidus: [27.37, 36.69],
  fairHavens: [24.8, 34.93],
  malta: [14.4, 35.95],
  syracuse: [15.29, 37.08],
  rhegium: [15.65, 38.11],
  puteoli: [14.12, 40.82],
  rome: [12.48, 41.89],
} satisfies Record<string, LonLat>;
export type Stop = keyof typeof P;

// Journeys, colour-coded on the map: 0 = conversion years, 1-3 = the three journeys, 4 = to Rome
export const JOURNEY_COLORS = ["#f3ead2", "#ffc93c", "#5ad1ff", "#ff8a6e", "#c7a6ff"];
export const JOURNEY_NAMES = ["Conversion", "1st journey", "2nd journey", "3rd journey", "To Rome"];

// A leg of the route: travelled stops, in order, on one journey. `drift` = dashed (no known track).
export type Leg = { j: number; stops: Stop[]; drift?: boolean };

// ---------- How each leg was travelled: Roman roads and passes on land, sea lanes at sea ----------
// A leg between two stops is a list of steps [point, mode] ending at the second stop. Land legs
// follow the known roads and passes (approximately); sea legs bend around coasts and islands where
// Acts names the course (under the lee of Cyprus, off Salmone, by Samothrace). Unlisted pairs are a
// straight land leg; SEA lists the straight sea legs. A leg listed one way is used both ways.
export type Mode = "land" | "sea";
type Step = [LonLat, Mode];
const land = (...pts: LonLat[]): Step[] => pts.map((p) => [p, "land"]);
const sea = (...pts: LonLat[]): Step[] => pts.map((p) => [p, "sea"]);
const ROADS: Record<string, Step[]> = {
  // Jerusalem - Samaria - Scythopolis - over the Jordan - Damascus
  "jerusalem>damascus": [...land([35.28, 32.21], [35.5, 32.5], [35.63, 33.0], [35.9, 33.3]), [P.damascus, "land"]],
  // up through Beth-horon and Antipatris (the night march, Acts 23:31)
  "jerusalem>caesarea": [...land([35.1, 31.88], [34.93, 32.1]), [P.caesarea, "land"]],
  "caesarea>tarsus": sea(P.tarsus),
  // Tarsus - Issus - the Syrian Gates over the Amanus - Antioch
  "tarsus>antioch": [...land([35.32, 37.0], [36.17, 36.84], [36.17, 36.59], [36.22, 36.49]), [P.antioch, "land"]],
  "seleucia>salamis": sea(P.salamis),
  // across Cyprus by Kition, Amathus and Kourion
  "salamis>paphos": [...land([33.63, 34.92], [33.14, 34.71], [32.89, 34.66]), [P.paphos, "land"]],
  "paphos>perga": sea(P.perga),
  // up over the Taurus into Pisidia
  "perga>pisidia": [...land([30.95, 37.3], [31.0, 37.75]), [P.pisidia, "land"]],
  "pisidia>iconium": [...land([31.9, 38.05]), [P.iconium, "land"]],
  // home from Attalia by sea to Seleucia, then up to Antioch (Acts 14:26)
  "attalia>antioch": [...sea(P.seleucia), [P.antioch, "land"]],
  // Tarsus - the Cilician Gates through the Taurus - Kybistra - Derbe
  "tarsus>derbe": [...land([34.89, 37.1], [34.78, 37.29], [34.55, 37.45], [34.05, 37.51]), [P.derbe, "land"]],
  // through Phrygia and Galatia, past Mysia, down to Troas (Acts 16:6-8)
  "pisidia>troas": [...land([30.6, 38.9], [30.2, 39.6], [28.9, 39.9], [27.5, 39.85]), [P.troas, "land"]],
  // by Samothrace to Neapolis (Acts 16:11)
  "troas>neapolis": sea([25.55, 40.45], P.neapolis),
  "troas>philippi": [...sea([25.55, 40.45], P.neapolis), [P.philippi, "land"]],
  // the Via Egnatia: Amphipolis, Apollonia, Thessalonica (Acts 17:1)
  "philippi>thessalonica": [...land([23.84, 40.82], [23.47, 40.64]), [P.thessalonica, "land"]],
  "thessalonica>berea": [...land([22.5, 40.6]), [P.berea, "land"]],
  // down to the sea, then by ship to Athens (Acts 17:14-15)
  "berea>athens": [...land([22.6, 40.37]), ...sea([23.1, 39.9], [23.6, 39.3], [24.5, 38.5], [24.2, 37.75], [23.63, 37.94]), [P.athens, "land"]],
  "athens>corinth": [...land([23.35, 38.0], [22.99, 37.92]), [P.corinth, "land"]],
  "cenchreae>ephesus": sea([23.6, 37.6], [25.0, 37.5], [26.5, 37.75], P.ephesus),
  "ephesus>caesarea": sea([27.2, 37.6], [27.5, 36.7], [28.2, 35.9], [31.0, 34.4], [33.5, 33.5], P.caesarea),
  // down the coast road: Shechem, Ptolemais, Tyre, Sidon, Berytus, Tripolis, Laodicea
  "jerusalem>antioch": [
    ...land([35.28, 32.21], [35.07, 32.92], [35.2, 33.27], [35.37, 33.56], [35.5, 33.9], [35.84, 34.44], [35.78, 35.52]),
    [P.antioch, "land"],
  ],
  "pisidia>galatia": [...land([31.7, 39.1]), [P.galatia, "land"]],
  // west across Phrygia and Lydia by Gordion and Sardis to Ephesus (Acts 19:1)
  "galatia>ephesus": [...land([31.99, 39.65], [30.5, 39.4], [29.3, 38.9], [28.04, 38.49], [27.6, 38.1]), [P.ephesus, "land"]],
  // up the coast by Smyrna and Pergamon
  "ephesus>troas": [...land([27.14, 38.42], [27.18, 39.12], [26.95, 39.5]), [P.troas, "land"]],
  // through Thessaly and Boeotia: Larissa, Lamia, Thebes, Megara, the Isthmus
  "berea>corinth": [...land([22.43, 39.64], [22.43, 38.9], [23.32, 38.32], [23.35, 38.0], [22.99, 37.92]), [P.corinth, "land"]],
  // Paul walked from Troas to Assos while the others sailed (Acts 20:13)
  "troas>assos": land(P.assos),
  "assos>mitylene": sea(P.mitylene),
  "mitylene>miletus": sea([26.22, 38.45], [27.05, 37.68], P.miletus),
  "ptolemais>caesarea": land(P.caesarea),
  // under the lee of Cyprus (Acts 27:4)
  "sidon>myra": sea([35.0, 35.6], [33.2, 35.8], P.myra),
  // under Crete, off Salmone, along the south coast (Acts 27:7-8)
  "cnidus>fairHavens": sea([26.32, 35.28], [25.5, 34.85], P.fairHavens),
  "rhegium>puteoli": sea([15.5, 38.6], [15.2, 39.5], [14.4, 40.4], P.puteoli),
  // the Via Appia: Capua, Sinuessa, Formiae, Fundi, Tarracina, the Forum of Appius, the Three
  // Taverns (Acts 28:15), Aricia, Rome
  "puteoli>rome": [
    ...land([14.25, 41.08], [13.84, 41.16], [13.6, 41.26], [13.45, 41.36], [13.25, 41.29], [13.0, 41.47], [12.88, 41.6], [12.67, 41.72]),
    [P.rome, "land"],
  ],
};
const SEA = new Set([
  "miletus>cos", "cos>rhodes", "rhodes>patara", "patara>tyre", "tyre>ptolemais", "caesarea>sidon", "myra>cnidus",
  "fairHavens>malta", "malta>syracuse", "syracuse>rhegium",
]);
// The steps from stop a to stop b
export const legSteps = (a: Stop, b: Stop): Step[] => {
  const fwd = ROADS[`${a}>${b}`];
  if (fwd) return fwd;
  const back = ROADS[`${b}>${a}`];
  if (back) {
    // reverse: the points run back towards a, each segment keeping its mode
    const pts: LonLat[] = [P[b] as LonLat, ...back.slice(0, -1).map((s) => s[0]).reverse(), P[a] as LonLat].slice(1);
    const modes = back.map((s) => s[1]).reverse();
    return pts.map((p, i) => [p, modes[i]]);
  }
  return [[P[b] as LonLat, SEA.has(`${a}>${b}`) || SEA.has(`${b}>${a}`) ? "sea" : "land"]];
};

export type Scar = "whipped" | "rods" | "stoned" | "wrecked";

export type Beat = {
  id: string;
  // when it starts: a narration line, optionally a word inside it
  line: string;
  mark?: string;
  lead?: number; // frames before the cue the beat starts (card in, route starts); default 3
  kicker: string;
  title: string;
  fact: string;
  view: View;
  journeyColor?: number; // the card's accent bar
  route?: Leg[]; // travelled this beat
  intended?: [Stop, Stop]; // a dashed route not (yet) travelled
  journey?: number; // frames for the route to draw (and the camera to follow)
  places?: Place[];
  lit?: string[];
  pop?: string;
  hold?: number;
  scar?: { kind: Scar; mark: string; to?: string }; // flashes that scar in the header (and changes it)
  // unused here, kept for the shared globe engine
  faded?: string[];
  path?: boolean;
};

const place = (name: string, stop: Stop, side?: "left" | "right"): Place => ({ name, at: P[stop], side });

export const BEATS: Beat[] = [
  {
    id: "paul",
    line: "b00",
    lead: 3,
    kicker: "Acts 9–28",
    title: "This is Paul",
    fact: "Over 14,000 km, measured on our map.",
    view: { lon: 24.6, lat: 37.4, radius: 2650 },
  },
  {
    id: "hunter",
    line: "b01",
    kicker: "Acts 8:3 · 9:1–2",
    title: "Saul the hunter",
    fact: "Letters from the high priest: arrest the believers in Damascus.",
    view: { lon: 35.75, lat: 32.75, radius: 5600 },
    intended: ["jerusalem", "damascus"],
    places: [place("Jerusalem", "jerusalem", "left"), place("Damascus", "damascus")],
    lit: ["Israel"],
  },
  {
    id: "road",
    line: "b02",
    lead: 8,
    kicker: "Acts 9:3–9",
    title: "The Damascus road",
    fact: "Blind for three days. He neither ate nor drank.",
    view: { lon: 35.95, lat: 33.0, radius: 5600 },
    journeyColor: 0,
    route: [{ j: 0, stops: ["jerusalem", "damascus"] }],
    journey: 34,
    places: [place("Damascus", "damascus")],
    lit: ["Syria"],
  },
  {
    id: "basket",
    line: "b03",
    kicker: "Acts 9:23–25",
    title: "Over the wall",
    fact: "They watched the gates day and night. Friends let him down in a basket.",
    view: { lon: 36.1, lat: 33.4, radius: 5600 },
    journeyColor: 0,
    places: [place("Damascus", "damascus")],
  },
  {
    id: "antioch",
    line: "b03",
    mark: "later",
    lead: 26,
    kicker: "Acts 11:26",
    title: "First called Christians",
    fact: "In Antioch, after Barnabas fetched Saul from Tarsus.",
    view: { lon: 35.55, lat: 34.5, radius: 4300 },
    journeyColor: 0,
    route: [{ j: 0, stops: ["damascus", "jerusalem", "caesarea", "tarsus", "antioch"] }],
    journey: 70,
    places: [place("Tarsus", "tarsus", "left"), place("Antioch", "antioch")],
    lit: ["Turkey"],
  },
  {
    id: "lystra",
    line: "b04",
    lead: 24,
    kicker: "Acts 14:11–19",
    title: "Left for dead",
    fact: "Called a god. Then stoned and dragged out of the city.",
    view: { lon: 33.1, lat: 36.75, radius: 5000 },
    journeyColor: 1,
    route: [{ j: 1, stops: ["antioch", "seleucia", "salamis", "paphos", "perga", "pisidia", "iconium", "lystra"] }],
    journey: 84,
    places: [place("Cyprus", "salamis"), place("Lystra", "lystra")],
    lit: ["Cyprus"],
    scar: { kind: "stoned", mark: "stoned" },
  },
  {
    id: "derbe",
    line: "b04",
    mark: "he",
    lead: 2,
    kicker: "Acts 14:20–26",
    title: "He went back in",
    fact: "Next day, on to Derbe. Then all the way home to Antioch.",
    view: { lon: 33.4, lat: 36.7, radius: 4300 },
    journeyColor: 1,
    route: [{ j: 1, stops: ["lystra", "derbe", "lystra", "iconium", "pisidia", "perga", "attalia", "antioch"] }],
    journey: 46,
    places: [place("Derbe", "derbe")],
  },
  {
    id: "vision",
    line: "b05",
    lead: 14,
    kicker: "Acts 16:6–10",
    title: "Come over to Macedonia",
    fact: "A vision at Troas, at night: a man pleading for help.",
    view: { lon: 29.6, lat: 38.4, radius: 3500 },
    journeyColor: 2,
    route: [{ j: 2, stops: ["antioch", "tarsus", "derbe", "lystra", "iconium", "pisidia", "troas"] }],
    journey: 70,
    places: [place("Troas", "troas", "left")],
  },
  {
    id: "europe",
    line: "b05",
    mark: "so",
    lead: 6,
    kicker: "Acts 16:11–12",
    title: "Into Europe",
    fact: "Across the Aegean to Philippi: the gospel's first stop in Europe.",
    view: { lon: 25.0, lat: 40.5, radius: 4600 },
    journeyColor: 2,
    route: [{ j: 2, stops: ["troas", "neapolis", "philippi"] }],
    journey: 40,
    places: [place("Philippi", "philippi")],
    lit: ["Greece"],
    pop: "Greece",
  },
  {
    id: "philippi",
    line: "b06",
    kicker: "Acts 16:22–26",
    title: "Midnight in Philippi",
    fact: "Beaten, locked in the stocks, singing. Then the earthquake.",
    view: { lon: 24.35, lat: 40.75, radius: 5600 },
    journeyColor: 2,
    places: [place("Philippi", "philippi")],
    scar: { kind: "rods", mark: "midnight" },
  },
  {
    id: "jailer",
    line: "b07",
    lead: 6,
    kicker: "Acts 16:28–34",
    title: "We are all here",
    fact: "No prisoner ran. That night the jailer and his household believed.",
    view: { lon: 23.5, lat: 39.6, radius: 4300 },
    journeyColor: 2,
    route: [{ j: 2, stops: ["philippi", "thessalonica", "berea", "athens"] }],
    journey: 86,
    places: [place("Thessalonica", "thessalonica")],
  },
  {
    id: "athens",
    line: "b07",
    mark: "athens",
    lead: 4,
    kicker: "Acts 17:23",
    title: "To an unknown god",
    fact: "Paul told the Athenians who the God they didn't know was.",
    view: { lon: 23.7, lat: 38.3, radius: 5400 },
    journeyColor: 2,
    places: [place("Athens", "athens")],
  },
  {
    id: "ephesus",
    line: "b08",
    lead: 40,
    kicker: "Acts 19:23–34",
    title: "Riot in Ephesus",
    fact: "A theatre built for ~25,000 (its capacity: Acts gives no count).",
    view: { lon: 29.6, lat: 36.2, radius: 2850 },
    journeyColor: 3,
    route: [
      { j: 2, stops: ["athens", "corinth", "cenchreae", "ephesus", "caesarea", "jerusalem", "antioch"] },
      { j: 3, stops: ["antioch", "tarsus", "derbe", "lystra", "iconium", "pisidia", "galatia", "ephesus"] },
    ],
    journey: 110,
    places: [place("Corinth", "corinth", "left"), place("Ephesus", "ephesus")],
  },
  {
    id: "seized",
    line: "b09",
    lead: 42,
    kicker: "Acts 21:30 · 23:12",
    title: "Seized in Jerusalem",
    fact: "Then more than 40 men swore not to eat until he was dead.",
    view: { lon: 33.2, lat: 33.6, radius: 3200 },
    journeyColor: 3,
    route: [
      {
        j: 3,
        stops: [
          "ephesus", "troas", "philippi", "thessalonica", "berea", "corinth", "berea", "thessalonica", "philippi", "troas",
          "assos", "mitylene", "miletus", "cos", "rhodes", "patara", "tyre", "ptolemais", "caesarea", "jerusalem",
        ],
      },
    ],
    journey: 96,
    places: [place("Jerusalem", "jerusalem", "left")],
  },
  {
    id: "soldiers",
    line: "b09",
    mark: "so",
    lead: 4,
    kicker: "Acts 23:23–33",
    title: "470 soldiers",
    fact: "200 soldiers, 70 horsemen, 200 spearmen: by night to Caesarea.",
    view: { lon: 35.0, lat: 32.15, radius: 5600 },
    journeyColor: 4,
    route: [{ j: 4, stops: ["jerusalem", "caesarea"] }],
    journey: 46,
    places: [place("Caesarea", "caesarea", "left")],
  },
  {
    id: "grainship",
    line: "b10",
    lead: 10,
    kicker: "Acts 27:6 · 27:37",
    title: "276 aboard",
    fact: "An Alexandrian grain ship, bound for Italy, late in the year.",
    view: { lon: 28.6, lat: 34.9, radius: 2900 },
    journeyColor: 4,
    route: [{ j: 4, stops: ["caesarea", "sidon", "myra", "cnidus", "fairHavens"] }],
    journey: 108,
    places: [place("Crete", "fairHavens", "left")],
  },
  {
    id: "storm",
    line: "b10",
    mark: "then",
    lead: 4,
    kicker: "Acts 27:18–20",
    title: "Fourteen days",
    fact: "No sun or stars for many days. They threw the wheat into the sea.",
    view: { lon: 22.4, lat: 35.1, radius: 4200 },
    journeyColor: 4,
  },
  {
    id: "four",
    line: "b11",
    lead: 3,
    kicker: "2 Corinthians 11:25",
    title: "Shipwreck number four",
    fact: "Paul listed three before this voyage. Malta made at least four.",
    view: { lon: 15.3, lat: 35.75, radius: 4600 },
    journeyColor: 4,
    route: [{ j: 4, stops: ["fairHavens", "malta"], drift: true }],
    journey: 30,
    places: [place("Malta", "malta", "left")],
    lit: ["Malta"],
    scar: { kind: "wrecked", mark: "this", to: "4+" },
  },
  {
    id: "survived",
    line: "b11",
    mark: "all",
    lead: 4,
    kicker: "Acts 27:41–44",
    title: "All 276 survived",
    fact: "Some swam. The rest came ashore on planks.",
    view: { lon: 14.45, lat: 35.9, radius: 5600 },
    journeyColor: 4,
    places: [place("Malta", "malta", "left")],
    pop: "Malta",
  },
  {
    id: "viper",
    line: "b12",
    kicker: "Acts 28:3–6",
    title: "The viper",
    fact: "They waited for him to swell up or drop dead. He felt no harm.",
    view: { lon: 14.42, lat: 35.93, radius: 5600 },
    journeyColor: 4,
    places: [place("Malta", "malta", "left")],
  },
  {
    id: "rome",
    line: "b13",
    lead: 30,
    kicker: "Acts 28:30–31",
    title: "Rome, at last",
    fact: "Two years in a rented house, preaching “without hindrance”.",
    view: { lon: 13.4, lat: 39.4, radius: 4100 },
    journeyColor: 4,
    route: [{ j: 4, stops: ["malta", "syracuse", "rhegium", "puteoli", "rome"] }],
    journey: 54,
    places: [place("Rome", "rome")],
    lit: ["Italy"],
    pop: "Italy",
  },
  {
    id: "tradition",
    line: "b13",
    mark: "tradition",
    lead: 4,
    kicker: "Tradition · not in the Bible",
    title: "Martyred in Rome",
    fact: "Acts ends with Paul alive, still preaching.",
    view: { lon: 12.9, lat: 41.2, radius: 5200 },
    journeyColor: 4,
    places: [place("Rome", "rome")],
  },
];

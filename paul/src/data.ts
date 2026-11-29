// Story beats for "Paul: One Man. 14,000 km." Country names match world-atlas (Natural Earth).
//
// Sources: Acts 7–28 and 2 Corinthians 11:24–25. Routes are straight legs between the towns Acts
// names, measured on this map (real roads and sea lanes were longer). Where Acts names only a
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
    places: [place("Thessalonica", "thessalonica"), place("Athens", "athens")],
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

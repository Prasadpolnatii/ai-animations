// Story beats for "Jonah: Sent East, Ran West". Country names match world-atlas (Natural Earth).
//
// Sources: the book of Jonah (chapters 1-3) and 2 Kings 14:25 (his home, Gath-hepher). Tarshish is
// most often identified with Tartessos in southern Spain (some say Sardinia or Tarsus): the cards say
// "probably". Where the storm struck and where the fish released him are not stated in the text.

export type LonLat = [number, number];
export type Place = { name: string; at: LonLat; side?: "left" | "right" };
export type View = { lon: number; lat: number; radius: number }; // radius = globe radius in px

export type Beat = {
  id: string;
  kicker: string;
  title: string;
  fact: string;
  view: View;
  lit?: string[];
  faded?: string[];
  arcs?: [LonLat, LonLat][];
  dashed?: boolean; // an intended route (not travelled)
  arcStagger?: number;
  places?: Place[];
  journey?: number; // frames for the gold route to draw (and the camera to follow)
  pop?: string; // country that lifts off the globe on arrival
  hold?: number; // the camera holds this framing until this many frames before the next beat
  major?: boolean;
  accent?: "major" | "minor";
  // unused here, kept for the shared globe engine
  year?: number;
  yearTo?: number;
  continents?: number;
  apostle?: boolean;
  sticker?: string;
  stat?: { from: number; to: number; label: string };
  path?: boolean;
};

export const P = {
  gathHepher: [35.32, 32.74], // his home town (2 Kings 14:25), near later Nazareth
  joppa: [34.75, 32.05],
  nineveh: [43.15, 36.36], // across the Tigris from modern Mosul
  tarshish: [-6.95, 37.26], // Tartessos, near Huelva (probably)
  storm: [30.55, 33.2], // somewhere out at sea on the way west (not stated)
  shore: [35.0, 32.85], // dry land (not stated): the Levant coast
} satisfies Record<string, LonLat>;

export const BEATS: Beat[] = [
  {
    id: "call",
    kicker: "Jonah 1:2",
    title: "Go to Nineveh",
    fact: "The capital of Assyria. About 900 km east.",
    view: { lon: 39.2, lat: 34.3, radius: 4300 },
    arcs: [[P.gathHepher, P.nineveh]],
    places: [{ name: "Nineveh", at: P.nineveh }],
    journey: 36,
    pop: "Iraq",
    accent: "minor",
  },
  {
    id: "joppa",
    kicker: "Jonah 1:3",
    title: "He went to Joppa",
    fact: "He found a ship going the other way, and paid the fare.",
    view: { lon: 34.45, lat: 32.15, radius: 5600 }, // close: the sharpest the satellite map allows
    hold: 40, // stays on the boat until it sails
    arcs: [[P.gathHepher, P.joppa]],
    places: [{ name: "Joppa", at: P.joppa, side: "right" }], // the land side, clear of the boat
    journey: 24,
    pop: "Israel",
    lit: ["Israel"],
  },
  {
    id: "tarshish",
    kicker: "Jonah 1:3",
    title: "Bound for Tarshish",
    fact: "Probably Tartessos in Spain: the far end of the known world.",
    view: { lon: 14.0, lat: 35.6, radius: 1450 }, // high and wide: Spain to the Levant, all in frame
    hold: 45,
    arcs: [[P.joppa, P.tarshish]],
    dashed: true,
    places: [{ name: "Tarshish", at: P.tarshish, side: "right" }],
    journey: 80, // the route draws west while the camera pulls back
    pop: "Spain",
    lit: ["Spain"],
    major: true,
    accent: "major",
  },
  {
    id: "storm",
    kicker: "Jonah 1:4",
    title: "A great storm",
    fact: "The sailors were afraid, and each cried out to his own god.",
    view: { lon: 31.2, lat: 33.0, radius: 5200 },
  },
  {
    id: "overboard",
    kicker: "Jonah 1:15",
    title: "Overboard",
    fact: "They threw him into the sea, and it stopped raging.",
    view: { lon: 30.8, lat: 33.05, radius: 5500 },
  },
  {
    id: "fish",
    kicker: "Jonah 1:17",
    title: "A great fish",
    fact: "Not a whale in the text: a great fish. Three days, three nights.",
    view: { lon: 30.9, lat: 33.0, radius: 5600 },
    major: true,
    accent: "minor",
  },
  {
    id: "dryland",
    kicker: "Jonah 2:10",
    title: "Dry land",
    fact: "Where? The text doesn't say.",
    view: { lon: 33.0, lat: 32.95, radius: 4200 },
    places: [{ name: "Dry land", at: P.shore, side: "right" }],
  },
  {
    id: "again",
    kicker: "Jonah 3:1",
    title: "A second time",
    fact: "The same call, almost word for word.",
    view: { lon: 39.0, lat: 34.4, radius: 4300 },
    arcs: [[P.shore, P.nineveh]],
    dashed: true,
    places: [{ name: "Nineveh", at: P.nineveh }],
  },
  {
    id: "went",
    kicker: "Jonah 3:3",
    title: "This time, he went",
    fact: "About 900 km on foot: a month or more.",
    view: { lon: 41.0, lat: 35.2, radius: 4800 },
    arcs: [[P.shore, P.nineveh]],
    journey: 54,
    places: [{ name: "Nineveh", at: P.nineveh }],
    lit: ["Iraq"],
    major: true,
  },
  {
    id: "nineveh",
    kicker: "Jonah 3:3",
    title: "Nineveh",
    fact: "“An exceedingly great city, three days’ journey across.”",
    view: { lon: 42.6, lat: 36.0, radius: 5500 },
    places: [{ name: "Nineveh", at: P.nineveh }],
    pop: "Iraq",
  },
  {
    id: "repented",
    kicker: "Jonah 3:5",
    title: "The city repented",
    fact: "From the king down, they fasted and turned from evil.",
    view: { lon: 40.5, lat: 35.0, radius: 3600 },
    places: [{ name: "Nineveh", at: P.nineveh }],
    pop: "Iraq",
    major: true,
    accent: "major",
  },
];

// Story beats for "Where the 12 Apostles Went" (Part 2 of the series).
// Country names match world-atlas (Natural Earth) `properties.name`.
//
// Sourcing: only James's death (Acts 12:2) and Matthias's selection (Acts 1:26) are in the New
// Testament. Every destination below is church tradition, labelled "By tradition" on screen.
// Some are early (Origen via Eusebius for Peter and Andrew; Irenaeus and Polycrates for John) and
// some are late and disputed (Simon, Jude, James son of Alphaeus). See README for the sources.

export type LonLat = [number, number];
export type Place = { name: string; at: LonLat; side?: "left" | "right" };

export type View = { lon: number; lat: number; radius: number }; // radius = globe radius in px

export type Beat = {
  year: number;
  yearTo?: number;
  kicker: string;
  title: string;
  fact: string;
  view: View;
  lit?: string[];
  faded?: string[];
  arcs?: [LonLat, LonLat][];
  arcStagger?: number; // frames between arcs (default 10)
  places?: Place[];
  continents?: number; // continents reached so far (shown in the header)
  apostle?: boolean; // counts towards "N of 12 apostles"
  journey?: number; // frames for the gold route to draw from Jerusalem to the destination
  pop?: string; // country that lifts off the globe on arrival (Natural Earth name)
  sticker?: string; // apostle sticker (public/stickers/<name>.png), shown beside the destination
  major?: boolean; // holds longer on screen
  // Turning point: gets the warm bloom (in the score's key at that moment) + sub-boom.
  accent?: "major" | "minor";
  stat?: { from: number; to: number; label: string };
  path?: boolean;
};

const P = {
  jerusalem: [35.23, 31.78],
  antioch: [36.16, 36.2],
  rome: [12.5, 41.9],
  scythia: [34.5, 46.6], // the steppe north of the Black Sea
  patras: [21.73, 38.25],
  patmos: [26.55, 37.31],
  ephesus: [27.34, 37.94],
  hierapolis: [29.12, 37.93],
  armenia: [44.5, 40.15],
  edessa: [38.79, 37.16],
  persia: [51.67, 32.65],
  gonio: [41.57, 41.56],
  muziris: [76.21, 10.2],
  mylapore: [80.27, 13.03],
  ethiopia: [38.75, 9.0],
  ostrakine: [33.4, 31.05], // northern Sinai, Egypt
} satisfies Record<string, LonLat>;

const J = P.jerusalem;

// Every apostle's route, for the opening burst and the finale.
const ALL_ROUTES: [LonLat, LonLat][] = [
  [J, P.rome],
  [J, P.patras],
  [J, P.scythia],
  [J, P.ephesus],
  [J, P.hierapolis],
  [J, P.armenia],
  [J, P.edessa],
  [J, P.persia],
  [J, P.gonio],
  [J, P.mylapore],
  [J, P.ethiopia],
  [J, P.ostrakine],
];

export const BEATS: Beat[] = [
  {
    year: 33,
    kicker: "Matthew 28:19",
    title: "“Go into all the world”",
    fact: "Twelve ordinary men. One command. Here is where they went.",
    view: { lon: 46, lat: 28, radius: 560 },
    arcs: ALL_ROUTES,
    arcStagger: 3,
    places: [{ name: "Jerusalem", at: J }],
    continents: 1,
    major: true,
    accent: "major",
  },
  {
    year: 44,
    kicker: "Acts 12:2 · AD 44",
    title: "James, son of Zebedee",
    fact: "The first apostle martyred, killed by Herod Agrippa in Jerusalem.",
    view: { lon: 35.2, lat: 31.8, radius: 2600 },
    places: [{ name: "Jerusalem", at: J }],
    apostle: true,
    sticker: "james-zebedee",
  },
  {
    year: 64,
    kicker: "By tradition · c. AD 64",
    title: "Peter",
    fact: "From Antioch to Rome, where he was crucified upside down.",
    view: { lon: 24, lat: 37.5, radius: 1150 },
    lit: ["Italy"],
    arcs: [
      [J, P.antioch],
      [P.antioch, P.rome],
    ],
    places: [
      { name: "Antioch", at: P.antioch },
      { name: "Rome", at: P.rome },
    ],
    continents: 2,
    apostle: true,
    pop: "Italy",
    sticker: "peter",
    journey: 40,
    accent: "minor",
  },
  {
    year: 60,
    kicker: "By tradition",
    title: "Andrew",
    fact: "Preached around the Black Sea; crucified at Patras, Greece.",
    view: { lon: 28, lat: 42, radius: 1100 },
    lit: ["Greece"],
    arcs: [
      [J, P.scythia],
      [P.scythia, P.patras],
    ],
    places: [
      { name: "Scythia", at: P.scythia },
      { name: "Patras", at: P.patras, side: "left" },
    ],
    apostle: true,
    pop: "Greece",
    sticker: "andrew",
    journey: 40,
  },
  {
    year: 95,
    kicker: "By tradition · c. AD 100",
    title: "John",
    fact: "Exiled to Patmos; said to be the only one to die of old age, at Ephesus.",
    view: { lon: 29.5, lat: 35.5, radius: 1900 },
    lit: ["Turkey"],
    arcs: [
      [J, P.patmos],
      [P.patmos, P.ephesus],
    ],
    places: [
      { name: "Patmos", at: P.patmos, side: "left" },
      { name: "Ephesus", at: P.ephesus },
    ],
    apostle: true,
    pop: "Turkey",
    sticker: "john",
    journey: 40,
  },
  {
    year: 80,
    kicker: "By tradition",
    title: "Philip",
    fact: "Died at Hierapolis; archaeologists announced his tomb there in 2011.",
    view: { lon: 31, lat: 35.5, radius: 1800 },
    arcs: [[J, P.hierapolis]],
    places: [{ name: "Hierapolis", at: P.hierapolis }],
    apostle: true,
    pop: "Turkey",
    sticker: "philip",
    journey: 40,
  },
  {
    year: 60,
    kicker: "By tradition",
    title: "Bartholomew",
    fact: "Armenia's church counts him, with Thaddeus, as its founder.",
    view: { lon: 40.5, lat: 37, radius: 1500 },
    lit: ["Armenia"],
    arcs: [[J, P.armenia]],
    places: [{ name: "Armenia", at: P.armenia, side: "left" }],
    apostle: true,
    pop: "Armenia",
    sticker: "bartholomew",
    journey: 40,
  },
  {
    year: 60,
    kicker: "By tradition",
    title: "Thaddeus (Jude)",
    fact: "Linked to Edessa and Armenia, and to Persia with Simon.",
    view: { lon: 40, lat: 36.5, radius: 1500 },
    arcs: [
      [J, P.edessa],
      [P.edessa, P.armenia],
    ],
    places: [{ name: "Edessa", at: P.edessa }],
    apostle: true,
    pop: "Turkey",
    sticker: "thaddeus",
    journey: 40,
  },
  {
    year: 65,
    kicker: "By a late tradition",
    title: "Simon the Zealot",
    fact: "Said to have preached in Persia, alongside Jude.",
    view: { lon: 44, lat: 32, radius: 1050 },
    lit: ["Iran"],
    arcs: [[J, P.persia]],
    places: [{ name: "Persia", at: P.persia }],
    apostle: true,
    pop: "Iran",
    sticker: "simon",
    journey: 40,
  },
  {
    year: 80,
    kicker: "Acts 1:26 · then tradition",
    title: "Matthias",
    fact: "Chosen to replace Judas; said to be buried at Gonio, Georgia.",
    view: { lon: 39, lat: 37.5, radius: 1350 },
    lit: ["Georgia"],
    arcs: [[J, P.gonio]],
    places: [{ name: "Gonio", at: P.gonio, side: "left" }],
    apostle: true,
    pop: "Georgia",
    sticker: "matthias",
    journey: 40,
  },
  {
    year: 52,
    yearTo: 72,
    kicker: "By tradition · AD 52–72",
    title: "Thomas",
    fact: "Landed in Kerala in AD 52; martyred near Chennai in AD 72.",
    view: { lon: 66, lat: 18, radius: 900 },
    lit: ["India"],
    arcs: [
      [J, P.muziris],
      [P.muziris, P.mylapore],
    ],
    places: [
      { name: "Kerala", at: P.muziris, side: "left" },
      { name: "Chennai", at: P.mylapore },
    ],
    apostle: true,
    pop: "India",
    sticker: "thomas",
    journey: 55,
    major: true,
    accent: "major",
  },
  {
    year: 60,
    kicker: "By tradition",
    title: "Matthew",
    fact: "Origen and Rufinus place him in Ethiopia; others say Persia.",
    view: { lon: 37, lat: 20, radius: 1000 },
    lit: ["Ethiopia"],
    arcs: [[J, P.ethiopia]],
    places: [{ name: "Ethiopia", at: P.ethiopia }],
    continents: 3,
    apostle: true,
    pop: "Ethiopia",
    sticker: "matthew",
    journey: 40,
    accent: "major",
  },
  {
    year: 62,
    kicker: "The least known",
    title: "James, son of Alphaeus",
    fact: "Traditions disagree: one says Egypt, others Jerusalem.",
    view: { lon: 33.5, lat: 30.5, radius: 2300 },
    lit: ["Egypt"],
    arcs: [[J, P.ostrakine]],
    places: [{ name: "Egypt", at: P.ostrakine, side: "left" }],
    apostle: true,
    pop: "Egypt",
    sticker: "james-alphaeus",
    journey: 40,
  },
  {
    year: 100,
    kicker: "Twelve roads",
    title: "Three continents",
    fact: "From one city to Rome, India and Ethiopia, by tradition within one lifetime.",
    view: { lon: 46, lat: 28, radius: 560 },
    arcs: ALL_ROUTES,
    arcStagger: 3,
    places: [{ name: "Jerusalem", at: J }],
    major: true,
    accent: "minor",
  },
];

export const END_YEAR = 100;

// Story beats for "How Christianity Moved Across the Map".
// Country names match world-atlas (Natural Earth) `properties.name`.
// Simplification: a country is lit when Christianity became established there (often
// a ruler's conversion or colonisation), not when every inhabitant converted.

export type LonLat = [number, number];
export type Place = { name: string; at: LonLat; side?: "left" | "right" };

export type View = { lon: number; lat: number; radius: number }; // radius = globe radius in px

export type Beat = {
  year: number;
  yearTo?: number; // year counter keeps running to this during the hold
  kicker: string;
  title: string;
  fact: string;
  view: View;
  lit?: string[]; // countries that turn gold
  faded?: string[]; // countries that dim (Christian heartland that later became Muslim-majority)
  arcs?: [LonLat, LonLat][];
  places?: Place[];
  continents?: number; // continents reached so far (shown in the header)
  major?: boolean; // holds longer on screen
  // Turning point: gets the warm bloom (in the score's key at that moment) + sub-boom.
  // Other beats only get a soft camera-flight whoosh.
  accent?: "major" | "minor";
  stat?: { from: number; to: number; label: string }; // counter shown during the hold
  path?: boolean; // draw places as a connected dotted path (centre-of-gravity beat)
};

const P = {
  jerusalem: [35.23, 31.78],
  caesarea: [34.89, 32.5],
  antioch: [36.16, 36.2],
  ephesus: [27.34, 37.94],
  philippi: [24.29, 41.01],
  corinth: [22.88, 37.91],
  rome: [12.5, 41.9],
  alexandria: [29.92, 31.2],
  carthage: [10.32, 36.85],
  kayseri: [35.49, 38.73],
  vagharshapat: [44.29, 40.16],
  aksum: [38.72, 14.13],
  mtskheta: [44.72, 41.84],
  constantinople: [28.98, 41.01],
  britainWest: [-3.0, 54.5],
  armagh: [-6.65, 54.35],
  canterbury: [1.08, 51.28],
  ctesiphon: [44.58, 33.09],
  xian: [108.94, 34.34],
  kerala: [76.27, 9.93],
  fritzlar: [9.27, 51.13],
  kyiv: [30.52, 50.45],
  trondheim: [10.4, 63.43],
  thingvellir: [-21.12, 64.26],
  krakow: [19.94, 50.06],
  vilnius: [25.28, 54.69],
  seville: [-5.98, 37.39],
  lisbon: [-9.14, 38.72],
  santoDomingo: [-69.93, 18.49],
  salvador: [-38.5, -12.97],
  navidad: [-104.68, 19.21],
  cebu: [123.89, 10.32],
  london: [-0.13, 51.51],
  jamestown: [-76.78, 37.21],
  moscow: [37.62, 55.75],
  yakutsk: [129.73, 62.03],
  seoul: [126.98, 37.57],
  sydney: [151.21, -33.87],
  madrid: [-3.7, 40.42],
  southOfTimbuktu: [-2.6, 14.6],
} satisfies Record<string, LonLat>;

const LATIN_AMERICA = [
  "Mexico", "Guatemala", "Belize", "Honduras", "El Salvador", "Nicaragua", "Costa Rica",
  "Panama", "Cuba", "Haiti", "Dominican Rep.", "Puerto Rico", "Jamaica", "Bahamas",
  "Colombia", "Venezuela", "Ecuador", "Peru", "Bolivia", "Chile", "Argentina", "Uruguay",
  "Paraguay", "Brazil", "Guyana", "Suriname", "Trinidad and Tobago", "Barbados",
  "Saint Lucia", "Grenada", "St. Vin. and Gren.", "Antigua and Barb.", "Dominica",
  "St. Kitts and Nevis",
];

const SUB_SAHARAN_CHRISTIAN_MAJORITY = [
  "South Africa", "Namibia", "Botswana", "Zimbabwe", "Zambia", "Malawi", "Mozambique",
  "Angola", "Dem. Rep. Congo", "Congo", "Gabon", "Cameroon", "Central African Rep.",
  "Eq. Guinea", "São Tomé and Principe", "Uganda", "Kenya", "Tanzania", "Rwanda", "Burundi",
  "S. Sudan", "Madagascar", "Lesotho", "eSwatini", "Ghana", "Liberia", "Seychelles",
  "Cabo Verde",
  // Roughly half Christian, half Muslim, but home to vast Christian communities
  // (Nigeria alone has one of the world's largest Christian populations).
  "Nigeria", "Côte d'Ivoire", "Togo",
];

const OCEANIA = [
  "Australia", "New Zealand", "Papua New Guinea", "Fiji", "Samoa", "Tonga", "Vanuatu",
  "Solomon Is.", "American Samoa", "New Caledonia", "Fr. Polynesia", "Micronesia",
  "Marshall Is.", "Palau", "Kiribati", "Nauru", "Guam", "N. Mariana Is.",
];

export const BEATS: Beat[] = [
  {
    year: 33,
    kicker: "Where it begins",
    title: "Jerusalem",
    fact: "About 120 followers of Jesus gather in one city.",
    view: { lon: 35.2, lat: 31.8, radius: 2700 },
    lit: ["Israel", "Palestine"],
    places: [{ name: "Jerusalem", at: P.jerusalem }],
    continents: 1,
    major: true,
    accent: "major",
  },
  {
    year: 40,
    kicker: "AD 40s",
    title: "Antioch",
    fact: "Believers are first called “Christians” here.",
    view: { lon: 35.6, lat: 34.2, radius: 2300 },
    lit: ["Syria", "Lebanon", "Jordan"],
    arcs: [[P.jerusalem, P.antioch]],
    places: [{ name: "Antioch", at: P.antioch }],
  },
  {
    year: 47,
    kicker: "AD 46–57",
    title: "Paul's journeys",
    fact: "Churches spring up across Asia Minor and Greece.",
    view: { lon: 29, lat: 38, radius: 1750 },
    lit: ["Turkey", "Greece", "Cyprus", "N. Cyprus", "Macedonia"],
    arcs: [
      [P.antioch, P.ephesus],
      [P.ephesus, P.philippi],
      [P.philippi, P.corinth],
    ],
    places: [
      { name: "Ephesus", at: P.ephesus },
      { name: "Philippi", at: P.philippi },
      { name: "Corinth", at: P.corinth, side: "left" },
    ],
    continents: 2,
  },
  {
    year: 60,
    kicker: "c. AD 60",
    title: "Rome",
    fact: "Paul reaches the capital of the empire, under arrest.",
    view: { lon: 23, lat: 37, radius: 1400 },
    lit: ["Italy", "Malta", "San Marino", "Vatican"],
    arcs: [[P.caesarea, P.rome]],
    places: [{ name: "Rome", at: P.rome }],
  },
  {
    year: 180,
    kicker: "AD 100s",
    title: "North Africa",
    fact: "Alexandria and Carthage become hubs of Christian thought.",
    view: { lon: 17, lat: 33, radius: 1250 },
    lit: ["Egypt", "Libya", "Tunisia", "Algeria"],
    arcs: [
      [P.jerusalem, P.alexandria],
      [P.rome, P.carthage],
    ],
    places: [
      { name: "Alexandria", at: P.alexandria },
      { name: "Carthage", at: P.carthage },
    ],
    continents: 3,
  },
  {
    year: 301,
    kicker: "The first Christian nation",
    title: "Armenia",
    fact: "King Tiridates III makes it the state religion.",
    view: { lon: 40, lat: 39, radius: 1600 },
    lit: ["Armenia"],
    arcs: [[P.kayseri, P.vagharshapat]],
    places: [{ name: "Armenia", at: P.vagharshapat }],
    major: true,
  },
  {
    year: 330,
    kicker: "c. AD 330",
    title: "Ethiopia & Georgia",
    fact: "The kings of Aksum and Georgia convert.",
    view: { lon: 41, lat: 28, radius: 950 },
    lit: ["Ethiopia", "Eritrea", "Georgia"],
    arcs: [
      [P.alexandria, P.aksum],
      [P.kayseri, P.mtskheta],
    ],
    places: [
      { name: "Aksum", at: P.aksum },
      { name: "Georgia", at: P.mtskheta },
    ],
  },
  {
    year: 380,
    kicker: "Legal since 313",
    title: "The Roman Empire",
    fact: "Christianity becomes the empire's official religion.",
    view: { lon: 14, lat: 40, radius: 900 },
    lit: [
      "Spain", "Portugal", "France", "Belgium", "Luxembourg", "Switzerland", "Austria",
      "Slovenia", "Croatia", "Bosnia and Herz.", "Serbia", "Montenegro", "Albania", "Kosovo",
      "Bulgaria", "Romania", "Morocco", "Andorra", "Monaco", "Liechtenstein",
    ],
    places: [{ name: "Constantinople", at: P.constantinople }],
    major: true,
    accent: "major",
  },
  {
    year: 432,
    kicker: "AD 432–597",
    title: "Ireland & Britain",
    fact: "Patrick preaches in Ireland; Augustine reaches England.",
    view: { lon: -2, lat: 51, radius: 1350 },
    lit: ["Ireland", "United Kingdom", "Isle of Man"],
    arcs: [
      [P.britainWest, P.armagh],
      [P.rome, P.canterbury],
    ],
    places: [
      { name: "Armagh", at: P.armagh },
      { name: "Canterbury", at: P.canterbury },
    ],
  },
  {
    year: 635,
    kicker: "The Church of the East",
    title: "China",
    fact: "The monk Alopen reaches the Tang capital, Chang'an.",
    view: { lon: 80, lat: 30, radius: 620 },
    lit: ["China", "India"],
    arcs: [[P.ctesiphon, P.xian]],
    places: [
      { name: "Chang'an", at: P.xian },
      { name: "Kerala, India", at: P.kerala },
    ],
    major: true,
  },
  {
    year: 637,
    kicker: "A turning point",
    title: "The Arab conquests",
    fact: "Over centuries, its birthplace becomes Muslim-majority.",
    view: { lon: 22, lat: 30, radius: 800 },
    accent: "minor",
    faded: [
      "Israel", "Palestine", "Jordan", "Syria", "Lebanon", "Egypt", "Libya", "Tunisia",
      "Algeria", "Morocco", "Turkey", "N. Cyprus",
    ],
  },
  {
    year: 723,
    kicker: "An English missionary",
    title: "Germany",
    fact: "Boniface fells the sacred Donar's Oak.",
    view: { lon: 6, lat: 51, radius: 1500 },
    lit: ["Germany", "Netherlands"],
    arcs: [[P.canterbury, P.fritzlar]],
    places: [{ name: "Geismar", at: P.fritzlar }],
  },
  {
    year: 988,
    kicker: "Eastern Europe",
    title: "Kyivan Rus'",
    fact: "Prince Vladimir is baptized. Poland and Hungary convert too.",
    view: { lon: 26, lat: 49, radius: 1100 },
    lit: ["Ukraine", "Belarus", "Poland", "Hungary", "Czechia", "Slovakia", "Moldova"],
    arcs: [[P.constantinople, P.kyiv]],
    places: [{ name: "Kyiv", at: P.kyiv }],
  },
  {
    year: 1000,
    kicker: "The north",
    title: "Scandinavia",
    fact: "Iceland's parliament votes to become Christian.",
    view: { lon: 4, lat: 61, radius: 950 },
    lit: ["Iceland", "Norway", "Denmark", "Sweden", "Finland", "Faeroe Is.", "Åland"],
    arcs: [[P.trondheim, P.thingvellir]],
    places: [{ name: "Iceland", at: P.thingvellir }],
  },
  {
    year: 1387,
    kicker: "Europe's last pagan state",
    title: "Lithuania",
    fact: "Converts after its king takes the Polish crown.",
    view: { lon: 23, lat: 54, radius: 1500 },
    lit: ["Lithuania", "Latvia", "Estonia"],
    arcs: [[P.krakow, P.vilnius]],
    places: [{ name: "Vilnius", at: P.vilnius }],
  },
  {
    year: 1492,
    kicker: "Across the Atlantic",
    title: "The Americas",
    fact: "Spain and Portugal bring it west, often by force.",
    view: { lon: -45, lat: 10, radius: 470 },
    lit: LATIN_AMERICA,
    arcs: [
      [P.seville, P.santoDomingo],
      [P.lisbon, P.salvador],
    ],
    continents: 5,
    major: true,
    accent: "minor",
  },
  {
    year: 1565,
    kicker: "Across the Pacific",
    title: "The Philippines",
    fact: "Spanish rule makes it Asia's largest Christian nation.",
    view: { lon: 150, lat: 15, radius: 580 },
    lit: ["Philippines"],
    arcs: [[P.navidad, P.cebu]],
    places: [{ name: "Cebu", at: P.cebu }],
  },
  {
    year: 1607,
    kicker: "North",
    title: "North America & Siberia",
    fact: "English settlers reach Jamestown; Russia crosses Siberia.",
    view: { lon: -150, lat: 62, radius: 470 },
    lit: ["United States of America", "Canada", "Russia", "St. Pierre and Miquelon"],
    arcs: [
      [P.london, P.jamestown],
      [P.moscow, P.yakutsk],
    ],
    places: [{ name: "Jamestown", at: P.jamestown }],
  },
  {
    year: 1784,
    kicker: "The missionary era",
    title: "Asia & the Pacific",
    fact: "Korea's church starts with lay believers; the Pacific follows.",
    view: { lon: 150, lat: -5, radius: 470 },
    lit: ["South Korea", ...OCEANIA, "Greenland"],
    places: [
      { name: "Korea", at: P.seoul },
      { name: "Sydney", at: P.sydney },
    ],
    continents: 6,
  },
  {
    year: 1900,
    yearTo: 2020,
    kicker: "1900 → 2020",
    title: "Africa",
    fact: "Christians in Africa: under 10 million in 1900.",
    view: { lon: 20, lat: 0, radius: 640 },
    lit: [...SUB_SAHARAN_CHRISTIAN_MAJORITY, "Timor-Leste"],
    stat: { from: 10, to: 697, label: "Christians in sub-Saharan Africa" },
    major: true,
    accent: "major",
  },
  {
    year: 2020,
    kicker: "Christianity's centre of gravity",
    title: "It moved south",
    fact: "Jerusalem → near Madrid (1910) → south of Timbuktu (2010).",
    view: { lon: 12, lat: 28, radius: 820 },
    places: [
      { name: "AD 33", at: P.jerusalem },
      { name: "1910", at: P.madrid },
      { name: "2010", at: P.southOfTimbuktu },
    ],
    path: true,
    major: true,
  },
];

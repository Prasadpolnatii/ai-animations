// Every branch drawn in the family tree.
// `lane` is the column (0 = far left). The trunk sits between lanes 2 and 3.
// Simplified genealogy: each church is drawn from the one it most directly
// grew out of. Many real histories have several parents.

export type BranchId =
  | "early"
  | "coe"
  | "oo"
  | "eo"
  | "cath"
  | "wald"
  | "morav"
  | "luth"
  | "ref"
  | "anab"
  | "menn"
  | "amish"
  | "presb"
  | "coc"
  | "angl"
  | "quak"
  | "bapt"
  | "sda"
  | "jw"
  | "meth"
  | "lds"
  | "salv"
  | "pent"
  | "aog"
  | "char"
  | "nondenom";

export type Branch = {
  id: BranchId;
  name: string;
  start: number;
  end?: number;
  parent?: BranchId;
  lane: number;
  color: string;
};

export const BRANCHES: Branch[] = [
  { id: "early", name: "The Early Church", start: 33, end: 1054, lane: 2.5, color: "#fff1c9" },

  // Eastern families
  { id: "coe", name: "Church of the East", start: 431, parent: "early", lane: 0, color: "#ff7b54" },
  { id: "oo", name: "Oriental Orthodox", start: 451, parent: "early", lane: 1, color: "#ff4d5e" },
  { id: "eo", name: "Eastern Orthodox", start: 1054, parent: "early", lane: 2, color: "#b57bff" },

  // Catholic and pre-Reformation movements
  { id: "cath", name: "Roman Catholic", start: 1054, parent: "early", lane: 3, color: "#ffc93c" },
  { id: "wald", name: "Waldensians", start: 1173, parent: "cath", lane: 4, color: "#b8e986" },
  { id: "morav", name: "Moravians", start: 1457, parent: "cath", lane: 5, color: "#7ed6a0" },

  // Magisterial Reformation
  { id: "luth", name: "Lutherans", start: 1517, parent: "cath", lane: 6, color: "#43d9f5" },
  { id: "ref", name: "Reformed", start: 1519, parent: "cath", lane: 7, color: "#4f9dff" },

  // Radical Reformation
  { id: "anab", name: "Anabaptists", start: 1525, parent: "ref", lane: 8, color: "#1fe0b4" },
  { id: "menn", name: "Mennonites", start: 1536, parent: "anab", lane: 9, color: "#2cc7b0" },
  { id: "amish", name: "Amish", start: 1693, parent: "menn", lane: 10, color: "#8ef0d6" },

  // Reformed descendants
  { id: "presb", name: "Presbyterians", start: 1560, parent: "ref", lane: 11, color: "#6b7dff" },
  { id: "coc", name: "Churches of Christ", start: 1832, parent: "presb", lane: 12, color: "#a3b1ff" },

  // English Reformation and descendants
  { id: "angl", name: "Anglicans", start: 1534, parent: "cath", lane: 13, color: "#ff5c8a" },
  { id: "quak", name: "Quakers", start: 1652, parent: "angl", lane: 14, color: "#ffa38a" },
  { id: "bapt", name: "Baptists", start: 1609, parent: "angl", lane: 15, color: "#ff9f1c" },
  { id: "sda", name: "Seventh-day Adventists", start: 1863, parent: "bapt", lane: 16, color: "#ffbf47" },
  { id: "jw", name: "Jehovah's Witnesses", start: 1879, parent: "sda", lane: 17, color: "#ffdca0" },
  { id: "meth", name: "Methodists", start: 1739, parent: "angl", lane: 18, color: "#f15bb5" },
  { id: "lds", name: "Latter-day Saints", start: 1830, parent: "meth", lane: 19, color: "#d9a3ff" },
  { id: "salv", name: "Salvation Army", start: 1865, parent: "meth", lane: 20, color: "#ff6f91" },

  // Pentecostal and modern movements
  { id: "pent", name: "Pentecostals", start: 1906, parent: "meth", lane: 21, color: "#ff2e7e" },
  { id: "aog", name: "Assemblies of God", start: 1914, parent: "pent", lane: 22, color: "#ff5f6d" },
  { id: "char", name: "Charismatics", start: 1960, parent: "pent", lane: 23, color: "#ff8fb1" },
  { id: "nondenom", name: "Non-denominational", start: 1965, parent: "char", lane: 24, color: "#ffd1e1" },
];

export const BRANCH_BY_ID = Object.fromEntries(BRANCHES.map((b) => [b.id, b])) as Record<
  BranchId,
  Branch
>;

// One card on screen per event. An event can create several branches (e.g. 1054).
export type ChurchEvent = {
  year: number;
  branches: BranchId[];
  kicker?: string; // defaults to "BRANCHES FROM <parent>"
  title: string;
  fact: string;
  color?: string; // defaults to the first branch's colour
  major?: boolean; // major events hold longer on screen
};

export const EVENTS: ChurchEvent[] = [
  {
    year: 33,
    branches: ["early"],
    kicker: "Where it all begins",
    title: "The Early Church",
    fact: "Pentecost in Jerusalem. One church, one faith, for now.",
    major: true,
  },
  {
    year: 431,
    branches: ["coe"],
    title: "Church of the East",
    fact: "Splits after the Council of Ephesus and reaches as far as China.",
  },
  {
    year: 451,
    branches: ["oo"],
    title: "Oriental Orthodox",
    fact: "Coptic, Armenian, Ethiopian & Syriac churches reject Chalcedon.",
  },
  {
    year: 1054,
    branches: ["eo", "cath"],
    kicker: "The trunk splits in two",
    title: "The Great Schism",
    fact: "Rome and Constantinople part ways: Catholic and Orthodox.",
    color: "#ffc93c",
    major: true,
  },
  {
    year: 1173,
    branches: ["wald"],
    title: "Waldensians",
    fact: "Peter Waldo's poor preachers in Lyon defy the Church.",
  },
  {
    year: 1457,
    branches: ["morav"],
    title: "Moravians",
    fact: "Followers of Jan Hus form the Unity of the Brethren.",
  },
  {
    year: 1517,
    branches: ["luth"],
    title: "Lutherans",
    fact: "Martin Luther's 95 Theses ignite the Reformation.",
    major: true,
  },
  {
    year: 1519,
    branches: ["ref"],
    title: "Reformed",
    fact: "Zwingli preaches reform in Zürich. Calvin later leads from Geneva.",
  },
  {
    year: 1525,
    branches: ["anab"],
    title: "Anabaptists",
    fact: "Radicals in Zürich baptize adults, and are hunted for it.",
  },
  {
    year: 1534,
    branches: ["angl"],
    title: "Anglicans",
    fact: "Henry VIII breaks with Rome: the Church of England.",
    major: true,
  },
  {
    year: 1536,
    branches: ["menn"],
    title: "Mennonites",
    fact: "Ex-priest Menno Simons gathers the scattered Anabaptists.",
  },
  {
    year: 1560,
    branches: ["presb"],
    title: "Presbyterians",
    fact: "John Knox leads the Scottish Reformation.",
  },
  {
    year: 1609,
    branches: ["bapt"],
    title: "Baptists",
    fact: "English exiles in Amsterdam baptize believers only.",
  },
  {
    year: 1652,
    branches: ["quak"],
    title: "Quakers",
    fact: "George Fox's Friends worship in silence, waiting on the Spirit.",
  },
  {
    year: 1693,
    branches: ["amish"],
    title: "Amish",
    fact: "Jakob Ammann splits from the Swiss Mennonites.",
  },
  {
    year: 1739,
    branches: ["meth"],
    title: "Methodists",
    fact: "John Wesley takes preaching out of churches and into the fields.",
  },
  {
    year: 1830,
    branches: ["lds"],
    title: "Latter-day Saints",
    fact: "Joseph Smith organizes a restorationist church in New York.",
  },
  {
    year: 1832,
    branches: ["coc"],
    title: "Churches of Christ",
    fact: "Stone & Campbell unite around “no creed but the Bible.”",
  },
  {
    year: 1863,
    branches: ["sda"],
    title: "Seventh-day Adventists",
    fact: "Former Millerites organize and keep a Saturday Sabbath.",
  },
  {
    year: 1865,
    branches: ["salv"],
    title: "Salvation Army",
    fact: "William & Catherine Booth's mission in London's East End.",
  },
  {
    year: 1879,
    branches: ["jw"],
    title: "Jehovah's Witnesses",
    fact: "Charles Taze Russell's Bible Students begin in Pittsburgh.",
  },
  {
    year: 1906,
    branches: ["pent"],
    title: "Pentecostals",
    fact: "The Azusa Street Revival erupts in Los Angeles.",
    major: true,
  },
  {
    year: 1914,
    branches: ["aog"],
    title: "Assemblies of God",
    fact: "Pentecostals organize in Hot Springs, Arkansas.",
  },
  {
    year: 1960,
    branches: ["char"],
    title: "Charismatics",
    fact: "Speaking in tongues spreads into mainline churches.",
  },
  {
    year: 1965,
    branches: ["nondenom"],
    title: "Non-denominational",
    fact: "Calvary Chapel and the Jesus Movement go independent.",
  },
];

export const END_YEAR = 2025;

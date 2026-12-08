/**
 * Ancient territories as APPROXIMATE extents (lon, lat), drawn only where the film introduces them.
 * Natural Earth has modern borders only, so these follow the accepted core geography of each
 * kingdom in the period discussed, not a surveyed border; whenever one is on screen the map
 * caption says "ancient territories: approximate extents". Modern countries use Natural Earth.
 */
export type Voice2 = "enemy" | "judah";
export type Territory = { label: string; voice: Voice2; period: string; pts: Array<[number, number]> };

export const TERRITORIES: Record<string, Territory> = {
  // Mesha's Moab: plateau east of the Dead Sea, Medeba/Nebo south past the Arnon to the Zered
  moab: { label: "Moab", voice: "enemy", period: "9th c. BC", pts: [[35.6, 31.78], [35.78, 31.83], [35.96, 31.82], [36.08, 31.7], [36.17, 31.52], [36.14, 31.32], [36.12, 31.12], [36.0, 30.97], [35.82, 30.94], [35.66, 30.98], [35.58, 31.1], [35.56, 31.25], [35.58, 31.4], [35.6, 31.55], [35.59, 31.68]] },
  // Northern kingdom (Omride era): Samaria hills, Jezreel and Galilee up to Dan, west of the Jordan
  israel: { label: "Israel", voice: "judah", period: "9th c. BC", pts: [[34.96, 32.92], [35.1, 33.08], [35.27, 33.26], [35.48, 33.29], [35.66, 33.26], [35.62, 33.02], [35.6, 32.78], [35.56, 32.55], [35.55, 32.3], [35.52, 32.08], [35.36, 31.98], [35.18, 31.96], [35.0, 32.1], [34.93, 32.3], [34.9, 32.55], [34.95, 32.75]] },
  // Judah: Judean hills and Shephelah (Lachish, Azekah) to the northern Negev
  judah: { label: "Judah", voice: "judah", period: "8th–6th c. BC", pts: [[34.82, 31.8], [35.02, 31.86], [35.25, 31.9], [35.4, 31.84], [35.47, 31.72], [35.44, 31.5], [35.4, 31.3], [35.34, 31.1], [35.25, 30.97], [35.0, 31.0], [34.84, 31.08], [34.74, 31.25], [34.72, 31.45], [34.76, 31.65]] },
  // Aram-Damascus
  aram: { label: "Aram", voice: "enemy", period: "9th c. BC", pts: [[35.88, 33.8], [36.15, 34.0], [36.45, 34.15], [36.8, 34.0], [37.05, 33.65], [36.98, 33.25], [36.75, 32.95], [36.42, 32.82], [36.1, 32.86], [35.92, 33.05], [35.84, 33.35], [35.86, 33.6]] },
  // Assyrian heartland: the Assur – Nineveh – Arbela triangle on the upper Tigris
  assyria: { label: "Assyria", voice: "enemy", period: "9th–7th c. BC", pts: [[42.55, 36.9], [43.4, 37.25], [44.35, 36.6], [44.25, 35.8], [43.5, 35.25], [43.05, 35.5], [42.75, 36.2]] },
  // Babylonia: southern Mesopotamia between the rivers
  babylonia: { label: "Babylonia", voice: "enemy", period: "6th c. BC", pts: [[43.6, 33.45], [44.65, 33.45], [46.0, 32.4], [47.6, 30.95], [47.2, 30.35], [45.8, 30.9], [44.6, 31.7], [43.8, 32.5]] },
  // Persis: the Persian homeland (Pasargadae, Persepolis)
  persia: { label: "Persia", voice: "enemy", period: "6th c. BC", pts: [[50.9, 31.0], [53.5, 31.35], [55.1, 30.0], [54.3, 28.5], [52.0, 28.55], [50.75, 29.6]] },
  // Roman province of Judaea (AD 6–41): Judea, Samaria, Idumea, with Caesarea on the coast
  judaea: { label: "Judaea (Roman)", voice: "enemy", period: "1st c. AD", pts: [[34.78, 32.62], [35.3, 32.56], [35.55, 32.3], [35.5, 31.5], [35.4, 30.95], [34.62, 31.0], [34.5, 31.4], [34.72, 32.05]] },
  // Roman province of Achaia: the Peloponnese and central Greece (Delphi, Corinth)
  achaia: { label: "Achaia (Roman)", voice: "enemy", period: "1st c. AD", pts: [[21.3, 38.3], [21.8, 38.72], [22.6, 38.76], [23.6, 38.6], [24.1, 38.2], [23.9, 37.8], [23.15, 37.9], [23.2, 37.3], [22.9, 36.45], [22.4, 36.4], [21.7, 36.8], [21.1, 37.6]] },
};

/** Two-voice palette for territories: crimson/terracotta for the enemy empires, warm amber for Israel/Judah/reference. */
export const TERRITORY_COLORS: Record<Voice2, { fill: string; dots: string; glow: string; line: string }> = {
  enemy: { fill: "#a8331f", dots: "rgba(255,170,140,0.85)", glow: "#ff5a36", line: "#ff8a64" },
  judah: { fill: "#c08a22", dots: "rgba(255,226,160,0.85)", glow: "#ffbe45", line: "#ffd88a" },
};

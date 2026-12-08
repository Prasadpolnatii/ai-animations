/**
 * Ancient territories. Geometry: src/data/territories.geo.json, built by tools/make_territories.py —
 * hand frontiers only on inland borders, everything else cut by real Natural Earth geography (coastline,
 * Dead Sea and Sea of Galilee shores, the Euphrates), neighbours sharing exact frontier points.
 * Inland frontiers are approximate, so the caption says so whenever one is on screen.
 */
export type Voice2 = "enemy" | "judah";
export type Territory = { label: string; voice: Voice2; period: string };

export const TERRITORIES: Record<string, Territory> = {
  // Mesha's Moab: plateau east of the Dead Sea, Medeba/Nebo south past the Arnon to the Zered
  moab: { label: "Moab", voice: "enemy", period: "9th c. BC" },
  // Northern kingdom (Omride era): Samaria hills, Jezreel and Galilee up to Dan, west of the Jordan
  israel: { label: "Israel", voice: "judah", period: "9th c. BC" },
  // Judah: Judean hills and Shephelah (Lachish, Azekah) to the northern Negev
  judah: { label: "Judah", voice: "judah", period: "8th–6th c. BC" },
  // Aram-Damascus
  aram: { label: "Aram", voice: "enemy", period: "9th c. BC" },
  // Assyrian heartland: the Assur – Nineveh – Arbela triangle on the upper Tigris
  assyria: { label: "Assyria", voice: "enemy", period: "9th–7th c. BC" },
  // Babylonia: southern Mesopotamia between the rivers
  babylonia: { label: "Babylonia", voice: "enemy", period: "6th c. BC" },
  // Persis: the Persian homeland (Pasargadae, Persepolis)
  persia: { label: "Persia", voice: "enemy", period: "6th c. BC" },
  // Roman province of Judaea (AD 6–41): Judea, Samaria, Idumea, with Caesarea on the coast
  judaea: { label: "Judaea (Roman)", voice: "enemy", period: "1st c. AD" },
  // Roman province of Achaia: the Peloponnese and central Greece (Delphi, Corinth)
  achaia: { label: "Achaia (Roman)", voice: "enemy", period: "1st c. AD" },
};

/** Two-voice palette for territories: crimson/terracotta for the enemy empires, warm amber for Israel/Judah/reference. */
export const TERRITORY_COLORS: Record<Voice2, { fill: string; dots: string; glow: string; line: string }> = {
  enemy: { fill: "#a8331f", dots: "rgba(255,170,140,0.85)", glow: "#ff5a36", line: "#ff8a64" },
  judah: { fill: "#c08a22", dots: "rgba(255,226,160,0.85)", glow: "#ffbe45", line: "#ffd88a" },
};

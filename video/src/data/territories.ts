/**
 * Ancient territories. Geometry: src/data/territories.geo.json, built by tools/make_territories.py —
 * hand frontiers only on inland borders, everything else cut by real Natural Earth geography (coastline,
 * Dead Sea and Sea of Galilee shores, the Euphrates), neighbours sharing exact frontier points.
 * Inland frontiers are approximate, so the caption says so whenever one is on screen.
 */
export type Voice2 = "enemy" | "judah";
export type Territory = { label: string; voice: Voice2; period: string; color: string };

export const TERRITORIES: Record<string, Territory> = {
  // Mesha's Moab: plateau east of the Dead Sea, Medeba/Nebo south past the Arnon to the Zered
  moab: { label: "Moab", voice: "enemy", period: "9th c. BC", color: "#C83CB9" },
  // Northern kingdom (Omride era): Samaria hills, Jezreel and Galilee up to Dan, west of the Jordan
  israel: { label: "Israel", voice: "judah", period: "9th c. BC", color: "#2E86FF" },
  // Judah: Judean hills and Shephelah (Lachish, Azekah) to the northern Negev
  judah: { label: "Judah", voice: "judah", period: "8th–6th c. BC", color: "#2E86FF" },
  // Aram-Damascus
  aram: { label: "Aram", voice: "enemy", period: "9th c. BC", color: "#D94436" },
  // Assyrian heartland: the Assur – Nineveh – Arbela triangle on the upper Tigris
  assyria: { label: "Assyria", voice: "enemy", period: "9th–7th c. BC", color: "#4CAF50" },
  // Babylonia: southern Mesopotamia between the rivers
  babylonia: { label: "Babylonia", voice: "enemy", period: "6th c. BC", color: "#E68A1E" },
  // Persis: the Persian homeland (Pasargadae, Persepolis)
  persia: { label: "Persia", voice: "enemy", period: "6th c. BC", color: "#1EA8B8" },
  // Roman province of Judaea (AD 6–41): Judea, Samaria, Idumea, with Caesarea on the coast
  judaea: { label: "Judaea (Roman)", voice: "enemy", period: "1st c. AD", color: "#D93838" },
  // Roman province of Achaia: the Peloponnese and central Greece (Delphi, Corinth)
  achaia: { label: "Achaia (Roman)", voice: "enemy", period: "1st c. AD", color: "#9C4DCC" },
};

/** Jewel-tone palette per territory (above) and per modern country; the two-voice colours are the fallback. */
export const MODERN_COLORS: Record<string, string> = { Jordan: "#F4A926" };
export const VOICE_COLORS: Record<Voice2, string> = { enemy: "#D94436", judah: "#2E86FF" };

/** Mix a hex colour toward white by `t` (0–1): the bright border tone of a fill. */
export const lighten = (hex: string, t: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * t));
  return `rgb(${ch.join(",")})`;
};

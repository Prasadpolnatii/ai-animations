import React from "react";
import { C, F } from "../theme";

export type Voice = "enemy" | "judah" | "modern";

/** The two voices of the film. `origin` names who made the record (Moab, Assyria, Rome…). */
export const VOICE = {
  enemy: { label: "Enemy record", color: C.enemy },
  judah: { label: "Judah's voice", color: C.judah },
  modern: { label: "Modern record", color: C.muted },
} as const;

const WedgeIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  // a cuneiform-style wedge: carved, to brag
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M3 5 L21 5 L12 12 Z" fill={color} />
    <path d="M12 12 L12.9 21 L11.1 21 Z" fill={color} />
  </svg>
);

const SealIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  // a seal ring: written by Judah's own hands
  <svg width={size} height={size} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="8.5" fill="none" stroke={color} strokeWidth="2.6" />
    <circle cx="12" cy="12" r="3" fill={color} />
  </svg>
);

export const VoiceBadge: React.FC<{ voice: Voice; origin?: string; size?: number; label?: string }> = ({
  voice,
  origin,
  size = 22,
  label,
}) => {
  const v = VOICE[voice];
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size * 0.55,
        padding: `${size * 0.35}px ${size * 0.8}px ${size * 0.32}px ${size * 0.6}px`,
        border: `1.5px solid ${v.color}`,
        borderRadius: 999,
        background: "rgba(11,10,9,0.72)",
        fontFamily: F.sans,
        fontWeight: 600,
        fontSize: size,
        letterSpacing: size * 0.16,
        textTransform: "uppercase",
        color: v.color,
        whiteSpace: "nowrap",
      }}
    >
      {voice === "enemy" ? <WedgeIcon color={v.color} size={size * 1.1} /> : <SealIcon color={v.color} size={size * 1.1} />}
      <span>{label ?? v.label}</span>
      {origin ? <span style={{ color: C.inkDim, fontWeight: 500 }}>· {origin}</span> : null}
    </div>
  );
};

/** Who made each primary source quoted in the film (keys = timeline.json quotes[].source). */
export const SOURCE_VOICE: Record<string, { voice: Voice; origin: string; label?: string; date: string }> = {
  "Mesha Stele": { voice: "enemy", origin: "Moab", date: "c. 840 BC" },
  "Black Obelisk": { voice: "enemy", origin: "Assyria", date: "c. 825 BC" },
  "Shalmaneser III statue": { voice: "enemy", origin: "Assyria", date: "9th century BC" },
  "Tel Dan Stele": { voice: "enemy", origin: "Aram-Damascus", date: "9th century BC" },
  "Siloam Inscription": { voice: "judah", origin: "Jerusalem", date: "c. 700 BC" },
  "Lachish Reliefs caption": { voice: "enemy", origin: "Assyria", date: "c. 700 BC" },
  "Sennacherib Prism": { voice: "enemy", origin: "Assyria", date: "c. 690 BC" },
  "Ketef Hinnom blessing": { voice: "judah", origin: "Jerusalem", date: "c. 600 BC" },
  "Babylonian Chronicle": { voice: "enemy", origin: "Babylon", date: "after 597 BC" },
  "Lachish Letter 4": { voice: "judah", origin: "Lachish", date: "c. 588 BC" },
  "Jehoiachin ration tablet": { voice: "enemy", origin: "Babylon", date: "c. 592 BC" },
  // Persia freed the exiles; the narration still lists it among the empires, so it keeps the empire colour
  "Cyrus Cylinder": { voice: "enemy", origin: "Persia", label: "Empire record", date: "after 539 BC" },
  "Wall Street Journal ad (1954)": { voice: "modern", origin: "New York", date: "1954" },
  "Caiaphas ossuary": { voice: "judah", origin: "Jerusalem", label: "Judean record", date: "1st century AD" },
  "Pilate Stone": { voice: "enemy", origin: "Rome", date: "c. AD 26–36" },
};

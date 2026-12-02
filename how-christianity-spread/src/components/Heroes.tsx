import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C } from "../data";
import { body, display } from "../fonts";
import { HEROES, Hero } from "../scenes";
import { GOLD } from "../timeline";
import { Chip } from "./Overlays";

// The hero cards: animated motion-graphics panels built in code (no generated images), in the
// navy/gold pill system. Each card rises in over 14 frames, plays its own animation, and leaves in 9.
// No faces; people only as distant silhouettes.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const cardIn = Easing.bezier(0.16, 1, 0.3, 1);
const W = 500;
const ART = 420; // the square artwork area

// ---------- Pentecost (Acts 2:1-11) ----------
// The fifteen peoples Acts 2:9-11 names, in its order, round Jerusalem; each flame lights in turn.
const PEOPLES = ["PARTHIA", "MEDIA", "ELAM", "MESOPOTAMIA", "JUDEA", "CAPPADOCIA", "PONTUS", "ASIA", "PHRYGIA", "PAMPHYLIA", "EGYPT", "LIBYA", "ROME", "CRETE", "ARABIA"];
const Flame: React.FC<{ lit: number; t: number; seed: number }> = ({ lit, t, seed }) => {
  const f = 1 + 0.08 * Math.sin(t * 9 + seed) * lit;
  return (
    <g transform={`scale(${(0.7 + 0.3 * lit) * f})`} opacity={0.25 + 0.75 * lit}>
      <path d="M0 -20 C9 -9 11 0 0 11 C-11 0 -9 -9 0 -20 Z" fill={lit > 0.5 ? "#ffb347" : "#7a6a4a"} />
      <path d="M0 -10 C4 -4 5 1 0 6 C-5 1 -4 -4 0 -10 Z" fill="#fff2c4" opacity={lit} />
    </g>
  );
};
const PentecostArt: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  const R = 132;
  return (
    <svg width={ART} height={ART} viewBox={`${-ART / 2} ${-ART / 2} ${ART} ${ART}`}>
      <defs>
        <radialGradient id="pc-glow">
          <stop offset="0" stopColor="#ffd98a" stopOpacity={0.55} />
          <stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle r={R + 40} fill="url(#pc-glow)" opacity={interpolate(local, [20, 90], [0, 0.6], clamp)} />
      <circle r={R} fill="none" stroke={GOLD} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="3 7" />
      {PEOPLES.map((name, i) => {
        const a = (i / PEOPLES.length) * Math.PI * 2 - Math.PI / 2;
        const lit = interpolate(local, [10 + i * 5, 22 + i * 5], [0, 1], clamp);
        const x = Math.cos(a) * R;
        const y = Math.sin(a) * R;
        const lx = Math.cos(a) * (R + 34);
        const ly = Math.sin(a) * (R + 34);
        return (
          <g key={name}>
            <line x1={x * 0.18} y1={y * 0.18} x2={x * 0.82} y2={y * 0.82} stroke={GOLD} strokeOpacity={0.25 * lit} strokeWidth={1} />
            <g transform={`translate(${x} ${y})`}>
              <Flame lit={lit} t={t} seed={i * 1.7} />
            </g>
            <text x={lx} y={ly + 4} textAnchor="middle" fill="#ffffff" fillOpacity={0.35 + 0.55 * lit} fontFamily={display} fontWeight={500} fontSize={12} letterSpacing={1.2}>
              {name}
            </text>
          </g>
        );
      })}
      <circle r={9} fill={GOLD} stroke="#fff6dc" strokeWidth={2} />
      <text y={34} textAnchor="middle" fill={GOLD} fontFamily={display} fontWeight={600} fontSize={16} letterSpacing={3}>
        JERUSALEM
      </text>
    </svg>
  );
};

// ---------- Paul's letters ----------
// A papyrus sheet unrolls and the opening of Romans (1:1) writes itself in Greek uncials, as papyri
// were written (capitals, no spaces between words); then a prisoner's chain draws across the corner.
const ROMANS = ["ΠΑΥΛΟΣΔΟΥΛΟΣ", "ΧΡΙΣΤΟΥΙΗΣΟΥ", "ΚΛΗΤΟΣΑΠΟΣΤΟΛΟΣ", "ΑΦΩΡΙΣΜΕΝΟΣ", "ΕΙΣΕΥΑΓΓΕΛΙΟΝ", "ΘΕΟΥ"];
const PaulArt: React.FC<{ local: number }> = ({ local }) => {
  const unroll = interpolate(local, [6, 34], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0, 0.25, 1) });
  const total = ROMANS.join("").length;
  const shown = Math.floor(interpolate(local, [30, 170], [0, total], clamp));
  const chain = interpolate(local, [180, 215], [0, 1], clamp);
  let used = 0;
  return (
    <svg width={ART} height={ART} viewBox={`0 0 ${ART} ${ART}`}>
      <defs>
        <linearGradient id="papyrus" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9d8a8" />
          <stop offset="1" stopColor="#cdb37c" />
        </linearGradient>
        <clipPath id="unroll">
          <rect x={40} y={30} width={340 * unroll} height={330} />
        </clipPath>
      </defs>
      <g clipPath="url(#unroll)">
        <path d="M40 34 Q120 28 200 34 T380 32 L382 356 Q300 362 210 356 T42 358 Z" fill="url(#papyrus)" />
        {Array.from({ length: 22 }, (_, i) => (
          <line key={i} x1={40} x2={382} y1={44 + i * 15} y2={44 + i * 15} stroke="#a8915e" strokeOpacity={0.16} strokeWidth={1} />
        ))}
        {ROMANS.map((line, i) => {
          const n = Math.max(0, Math.min(line.length, shown - used));
          used += line.length;
          return (
            <text key={i} x={62} y={84 + i * 44} fill="#3a2a17" fontFamily="'DejaVu Serif', 'Noto Serif', serif" fontSize={25} letterSpacing={1.5}>
              {line.slice(0, n)}
            </text>
          );
        })}
      </g>
      {/* the roll at the leading edge */}
      <rect x={34 + 340 * unroll} y={26} width={14} height={338} rx={7} fill="#b89a60" opacity={unroll < 1 ? 1 : 0} />
      {/* a prisoner's chain */}
      <g opacity={chain} transform={`translate(${250 + (1 - chain) * 30} 330) rotate(-18)`}>
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={k * 30} y={k % 2 ? -6 : -11} width={40} height={k % 2 ? 12 : 22} rx={k % 2 ? 6 : 11} fill="none" stroke="#c9ced8" strokeWidth={5} />
        ))}
      </g>
      <text x={ART / 2} y={402} textAnchor="middle" fill="#ffffff" fillOpacity={0.7 * interpolate(local, [60, 80], [0, 1], clamp)} fontFamily={body} fontSize={15}>
        Romans 1:1 in Greek: “Paul, a servant of Christ Jesus…”
      </text>
    </svg>
  );
};

// ---------- The Dura-Europos house church (c. 240) ----------
// A schematic of the excavated plan (Yale, 1931-32): a courtyard house whose south rooms were joined
// into one assembly hall, and whose north-west room became a baptistery, its walls painted. The walls
// draw themselves, then the two church rooms fill.
const DURA_WALLS = [
  "M60 70 H360 V350 H60 Z", // the outer wall
  "M60 150 H140 M140 70 V262", // the baptistery and the west rooms
  "M140 150 H300 V262", // the courtyard's north and east sides
  "M300 70 V150 M300 200 H360", // the east rooms
  "M60 262 H360", // the assembly hall's north wall
  "M330 262 V350", // the dais end
];
const DuraArt: React.FC<{ local: number }> = ({ local }) => {
  const draw = (k: number) => interpolate(local, [6 + k * 8, 40 + k * 8], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0, 0.25, 1) });
  const hall = interpolate(local, [95, 125], [0, 1], clamp);
  const bapt = interpolate(local, [135, 165], [0, 1], clamp);
  const label = (o: number) => ({ fill: "#ffffff", fillOpacity: 0.85 * o, fontFamily: display, fontWeight: 500, fontSize: 14, letterSpacing: 2, textAnchor: "middle" as const });
  return (
    <svg width={ART} height={ART} viewBox={`0 0 ${ART} ${ART}`}>
      <rect x={60} y={70} width={300} height={280} fill="#1a2140" opacity={interpolate(local, [0, 20], [0, 1], clamp)} />
      {/* the assembly hall (soft gold) and the baptistery (soft blue), with its font under a canopy at the west end */}
      <rect x={60} y={262} width={270} height={88} fill={GOLD} fillOpacity={0.22 * hall} />
      <rect x={330} y={262} width={30} height={88} fill={GOLD} fillOpacity={0.4 * hall} />
      <rect x={60} y={70} width={80} height={80} fill="#5ad1ff" fillOpacity={0.24 * bapt} />
      <g opacity={bapt}>
        <rect x={68} y={92} width={26} height={40} rx={3} fill="none" stroke="#bff3ff" strokeWidth={2} />
        <path d="M66 94 Q81 76 96 94" fill="none" stroke="#bff3ff" strokeWidth={2} />
        {/* the painted walls: small panels along the room */}
        {[0, 1, 2].map((k) => (
          <rect key={k} x={102 + k * 0} y={80 + k * 22} width={30} height={14} fill="none" stroke="#bff3ff" strokeOpacity={0.55} strokeWidth={1.2} />
        ))}
      </g>
      {DURA_WALLS.map((d, k) => (
        <path key={k} d={d} pathLength={1} fill="none" stroke="#f3ead2" strokeWidth={k === 0 ? 5 : 3.2} strokeLinecap="square" strokeDasharray="1 1" strokeDashoffset={1 - draw(k)} />
      ))}
      {/* the doorway from the street */}
      <rect x={356} y={160} width={8} height={28} fill="#0b1026" opacity={draw(0)} />
      <text x={220} y={212} {...label(interpolate(local, [60, 80], [0, 1], clamp))}>COURTYARD</text>
      <text x={195} y={312} {...label(hall)}>ASSEMBLY HALL</text>
      <text x={100} y={166} {...label(bapt)} fontSize={12}>BAPTISTERY</text>
      <text x={210} y={52} {...label(interpolate(local, [20, 40], [0, 0.8], clamp))} fontSize={12} letterSpacing={4}>
        N ↑ · ABOUT 20 M ACROSS
      </text>
      <text x={ART / 2} y={392} textAnchor="middle" fill="#ffffff" fillOpacity={0.65 * interpolate(local, [40, 60], [0, 1], clamp)} fontFamily={body} fontSize={15}>
        Schematic plan, after the Yale excavation
      </text>
    </svg>
  );
};

// ---------- Ezana's coin (c. 340) ----------
// A gold coin turns: the old face (a crescent holding a disc) flips over to the new one (a cross),
// on "became a cross"; then a glint. Drawn as symbols only, no portrait.
const CoinFace: React.FC<{ face: "old" | "new"; id: string }> = ({ face, id }) => (
  <g>
    <defs>
      <radialGradient id={`${id}-g`} cx="0.38" cy="0.32" r="0.8">
        <stop offset="0" stopColor="#ffe9a6" />
        <stop offset="0.55" stopColor="#d9a93c" />
        <stop offset="1" stopColor="#8a6419" />
      </radialGradient>
    </defs>
    <circle r={140} fill={`url(#${id}-g)`} />
    {Array.from({ length: 60 }, (_, k) => {
      const a = (k / 60) * Math.PI * 2;
      return <circle key={k} cx={Math.cos(a) * 128} cy={Math.sin(a) * 128} r={3} fill="#7a5410" fillOpacity={0.55} />;
    })}
    <circle r={116} fill="none" stroke="#7a5410" strokeOpacity={0.4} strokeWidth={2} />
    {face === "old" ? (
      <g fill="#6b4a0e" fillOpacity={0.85}>
        <path d="M-52 -6 A56 56 0 0 0 52 -6 A46 46 0 0 1 -52 -6 Z" transform="translate(0 20)" />
        <circle cx={0} cy={-18} r={26} />
      </g>
    ) : (
      <g fill="#6b4a0e" fillOpacity={0.85}>
        <path d="M-14 -70 H14 V-14 H70 V14 H14 V70 H-14 V14 H-70 V-14 H-14 Z" />
      </g>
    )}
  </g>
);
const EzanaArt: React.FC<{ local: number }> = ({ local }) => {
  // a slow sway, then the flip (half a turn) on "became a cross", landing with a small settle
  const flip = interpolate(local, [108, 140], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.3, 1) });
  const sway = 0.28 * Math.sin(local / 24) * (1 - flip) + 0.12 * Math.sin(local / 30) * flip * interpolate(local, [140, 200], [1, 0.3], clamp);
  const theta = flip * Math.PI + sway;
  const c = Math.cos(theta);
  const face = c >= 0 ? "old" : "new";
  const edge = Math.abs(Math.sin(theta)) * 12;
  const glint = interpolate(local, [148, 178], [-1, 1], clamp);
  const label = (o: number) => ({ textAnchor: "middle" as const, fill: "#ffffff", fillOpacity: 0.7 * o, fontFamily: display, fontWeight: 500, fontSize: 15, letterSpacing: 3 });
  return (
    <svg width={ART} height={ART} viewBox={`${-ART / 2} ${-ART / 2} ${ART} ${ART}`}>
      <defs>
        <clipPath id="ez-clip">
          <circle r={140} />
        </clipPath>
        <linearGradient id="ez-glint" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={0.55} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <ellipse cx={0} cy={168} rx={120} ry={10} fill="#000" fillOpacity={0.35} />
      <g transform="translate(0 -14)">
        {/* the coin's edge, seen as it turns */}
        <ellipse cx={(c >= 0 ? 1 : -1) * edge * 0.5} cy={0} rx={Math.max(1, 140 * Math.abs(c)) + edge * 0.5} ry={140} fill="#8a6419" />
        <g transform={`scale(${Math.max(0.02, Math.abs(c))} 1)`}>
          <CoinFace face={face} id={`ez-${face}`} />
          {face === "new" ? (
            <g clipPath="url(#ez-clip)">
              <rect x={-60 + glint * 200} y={-160} width={120} height={320} fill="url(#ez-glint)" transform="rotate(20)" />
            </g>
          ) : null}
        </g>
      </g>
      <text x={-110} y={186} {...label(interpolate(local, [20, 40], [0, 1], clamp) * (face === "old" ? 1 : 0.45))}>CRESCENT AND DISC</text>
      <text x={110} y={186} {...label(interpolate(local, [125, 145], [0, 1], clamp))}>CROSS</text>
      <text x={0} y={186} {...label(interpolate(local, [125, 145], [0, 1], clamp))}>→</text>
    </svg>
  );
};

const ART_FOR: Record<Hero["id"], React.FC<{ local: number }>> = { pentecost: PentecostArt, paul: PaulArt, dura: DuraArt, ezana: EzanaArt };

const HeroCard: React.FC<{ h: Hero; frame: number }> = ({ h, frame }) => {
  if (frame < h.from || frame > h.to) return null;
  const i = interpolate(frame, [h.from, h.from + 14], [0, 1], { ...clamp, easing: cardIn });
  const o = interpolate(frame, [h.to - 9, h.to], [1, 0], clamp);
  const Art = ART_FOR[h.id];
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        top: 150,
        width: W,
        opacity: Math.min(i, o),
        transform: `translateY(${(1 - i) * 40}px)`,
        borderRadius: 22,
        background: "rgba(11,16,38,0.86)",
        border: `1.5px solid rgba(255,201,60,0.55)`,
        boxShadow: "0 18px 50px rgba(0,0,0,0.5)",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", justifyContent: "center", paddingTop: 20 }}>
        <Art local={frame - h.from} />
      </div>
      <div style={{ padding: "6px 28px 24px" }}>
        <div style={{ marginBottom: 8 }}>{h.tags.map((t) => <Chip key={t} tag={t} />)}</div>
        <div style={{ fontFamily: display, fontWeight: 600, fontSize: 36, letterSpacing: 1.5, color: "#ffffff" }}>{h.title}</div>
        <div style={{ fontFamily: body, fontSize: 18, color: "rgba(255,255,255,0.75)", marginTop: 4 }}>{h.source}</div>
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: C.gold, opacity: 0.85 }} />
    </div>
  );
};

export const Heroes: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {HEROES.map((h) => (
        <HeroCard key={h.id} h={h} frame={frame} />
      ))}
    </>
  );
};

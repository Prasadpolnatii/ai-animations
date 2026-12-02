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

const ART_FOR: Record<Hero["id"], React.FC<{ local: number }>> = { pentecost: PentecostArt, paul: PaulArt };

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

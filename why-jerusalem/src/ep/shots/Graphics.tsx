import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile } from "remotion";
import ascent from "../../data/ascent.json";
import { colors, fonts } from "../../theme";
import { Cue, TypeCues, useShot, useT } from "../shot";
import { prog, wordsOf } from "../time";

const norm = (s: string) => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, "");

const Desk: React.FC<{ tone?: "dark" | "paper" | "red" | "night"; children?: React.ReactNode }> = ({ tone = "dark", children }) => (
  <AbsoluteFill
    style={{
      background:
        tone === "paper" ? colors.paper
        : tone === "red" ? "radial-gradient(ellipse at 50% 45%, #5a1410 0%, #1a0605 75%)"
        : tone === "night" ? "radial-gradient(ellipse at 50% 40%, #16223a 0%, #05070c 75%)"
        : "radial-gradient(ellipse at 50% 45%, #2a231c 0%, #0b0a09 75%)",
    }}
  >
    <Img
      src={staticFile("tex/paper_grey.jpg")}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: tone === "paper" ? 0.45 : 0.09, mixBlendMode: tone === "paper" ? "multiply" : "screen" }}
    />
    {children}
  </AbsoluteFill>
);

/**
 * Scripture / source quote. Each displayed word lights up the moment the
 * narrator says it (whisper word timings), key words get a marker highlight.
 */
export const QuoteShot: React.FC<{
  beat: string;
  text: string;
  source: string;
  highlight?: string[];
  bg?: string;
  size?: number;
  tone?: "dark" | "paper" | "red" | "night";
  lang?: { text: string; at: number }[];
}> = ({ beat, text, source, highlight = [], bg, size = 78, tone = "dark", lang = [] }) => {
  const t = useT();
  const { start } = useShot();
  const spoken = wordsOf(beat);
  const display = text.split(/\s+/);
  let j = 0;
  let last = start + 0.3;
  const times = display.map((w) => {
    const n = norm(w);
    for (let k = j; k < spoken.length; k++) {
      if (norm(spoken[k].w) === n) {
        j = k + 1;
        last = spoken[k].s;
        return last;
      }
    }
    last += 0.18;
    return last;
  });
  const hl = new Set(highlight.map(norm));
  const paper = tone === "paper";
  return (
    <Desk tone={tone}>
      {bg ? <Img src={staticFile(bg)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "blur(30px) brightness(0.3)", scale: "1.1" }} /> : null}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 200px", scale: String(1 + (t - start) * 0.006) }}>
        <div style={{ fontFamily: fonts.display, fontSize: 200, lineHeight: 0.6, color: colors.red, opacity: 0.85, alignSelf: "flex-start", marginLeft: 40 }}>“</div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `${size * 0.12}px ${size * 0.26}px`, maxWidth: 1500 }}>
          {display.map((w, i) => {
            const p = prog(t, times[i] - 0.05, 0.35, Easing.out(Easing.cubic));
            const isH = hl.has(norm(w));
            const hp = isH ? prog(t, times[i] + 0.15, 0.45) : 0;
            return (
              <span
                key={i}
                style={{
                  position: "relative", fontFamily: fonts.serifItalic, fontWeight: 600, fontSize: size, lineHeight: 1.15,
                  color: paper ? colors.ink : colors.paper, opacity: 0.18 + p * 0.82, translate: `0 ${(1 - p) * 14}px`,
                  filter: p < 0.99 ? `blur(${(1 - p) * 6}px)` : undefined,
                }}
              >
                {isH ? (
                  <span style={{ position: "absolute", left: -6, right: -6, top: "18%", bottom: "8%", background: colors.highlight, transformOrigin: "left", transform: `scaleX(${hp})`, zIndex: -1, mixBlendMode: paper ? "multiply" : "normal", opacity: paper ? 1 : 0.55 }} />
                ) : null}
                {w}
              </span>
            );
          })}
        </div>
        {lang.map((l, i) => (
          <div key={i} style={{ fontFamily: "FreeSerif", fontSize: 44, color: colors.gold, marginTop: i ? 4 : 36, opacity: prog(t, l.at, 0.5) }}>{l.text}</div>
        ))}
        <div style={{ marginTop: 44, fontFamily: fonts.label, fontWeight: 600, fontSize: 34, letterSpacing: 8, color: paper ? colors.red : colors.gold, opacity: prog(t, start + 0.6, 0.6) }}>— {source}</div>
      </AbsoluteFill>
      <Cue at={start} sfx="whoosh_short" vol={0.3} />
    </Desk>
  );
};

/** Case-file dossier for a historical figure (no invented portraits). */
export const Dossier: React.FC<{
  name: string;
  role: string;
  photo?: string;
  noPortrait?: string;
  fields: { k: string; v: string; at: number }[];
  stamp?: { text: string; at: number; color?: string };
}> = ({ name, role, photo, noPortrait = "NO PORTRAIT SURVIVES", fields, stamp }) => {
  const t = useT();
  const { start, end } = useShot();
  const lt = t - start;
  const s = prog(lt, 0, 0.6, Easing.out(Easing.back(1.1)));
  const push = 1 + (t - start) / Math.max(4, end - start) * 0.05;
  const sp = stamp ? prog(t, stamp.at, 0.22, Easing.out(Easing.back(2.2))) : 0;
  const typedName = Math.floor(Math.max(0, lt - 0.4) * 22);
  return (
    <Desk>
      <AbsoluteFill style={{ scale: String(push) }}>
        <div
          style={{
            position: "absolute", left: 260, top: 110, width: 1400, height: 860, background: "#e8dcc2", rotate: `${-1.2 + (1 - s) * -6}deg`,
            translate: `0 ${(1 - s) * 700}px`, boxShadow: "0 40px 90px rgba(0,0,0,0.65)",
          }}
        >
          <div style={{ position: "absolute", left: 40, top: -42, width: 300, height: 60, background: "#d8c8a6", borderRadius: "10px 10px 0 0" }} />
          <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "multiply", opacity: 0.4 }} />
          <div style={{ position: "absolute", left: 70, top: 70, width: 400, height: 520, background: "#2a241d", overflow: "hidden", boxShadow: "inset 0 0 40px rgba(0,0,0,0.8)" }}>
            {photo ? (
              <Img src={staticFile(photo)} style={{ width: "100%", height: "100%", objectFit: "contain", filter: "sepia(0.3) contrast(1.1)" }} />
            ) : (
              <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 200 240" width={300}>
                  <path d="M100,40 C135,40 150,70 148,100 C146,130 128,150 100,150 C72,150 54,130 52,100 C50,70 65,40 100,40 Z M30,240 C35,185 65,165 100,165 C135,165 165,185 170,240 Z" fill="#4a4035" />
                  <text x="100" y="118" textAnchor="middle" fontSize="70" fill="#8a7a62" fontFamily="serif">?</text>
                </svg>
                <div style={{ fontFamily: fonts.type, fontSize: 22, color: "#b9a988", marginTop: 14, textAlign: "center", padding: "0 20px" }}>{noPortrait}</div>
              </AbsoluteFill>
            )}
          </div>
          <div style={{ position: "absolute", left: 540, top: 70, right: 70 }}>
            <div style={{ fontFamily: fonts.label, fontSize: 28, letterSpacing: 10, color: colors.red }}>{role}</div>
            <div style={{ fontFamily: fonts.type, fontSize: 84, color: colors.ink, marginTop: 10, minHeight: 100 }}>{name.slice(0, typedName)}</div>
            <div style={{ height: 3, background: colors.ink, margin: "18px 0 26px", width: `${prog(lt, 0.6, 0.8) * 100}%` }} />
            {fields.map((f, i) => {
              const n = Math.floor(Math.max(0, t - f.at) * 38);
              if (n <= 0) return null;
              return (
                <div key={i} style={{ display: "flex", gap: 24, fontFamily: fonts.type, fontSize: 34, lineHeight: 1.5, color: colors.ink }}>
                  <div style={{ width: 200, color: colors.inkSoft, flexShrink: 0 }}>{f.k.slice(0, n)}</div>
                  <div>{f.v.slice(0, Math.max(0, n - f.k.length))}</div>
                </div>
              );
            })}
          </div>
          {stamp && sp > 0 ? (
            <div
              style={{
                position: "absolute", right: 90, bottom: 80, border: `8px solid ${stamp.color ?? colors.red}`, color: stamp.color ?? colors.red,
                fontFamily: fonts.label, fontWeight: 700, fontSize: 64, letterSpacing: 6, padding: "6px 26px", rotate: "-9deg",
                scale: String(interpolate(sp, [0, 1], [2.4, 1])), opacity: Math.min(1, sp * 1.5) * 0.88, mixBlendMode: "multiply",
              }}
            >
              {stamp.text}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
      <Cue at={start} sfx="paper_long" vol={0.5} />
      <TypeCues at={start + 0.4} chars={name.length} cps={22} />
      {fields.map((f, i) => <TypeCues key={i} at={f.at} chars={f.k.length + f.v.length} cps={38} />)}
      {stamp ? <Cue at={stamp.at} sfx="stamp" vol={0.8} /> : null}
    </Desk>
  );
};

const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : y === 0 ? "AD 1" : `AD ${y}`);

/** Horizontal timeline: camera pans/zooms along the years; events drop in. */
export const TimelineShot: React.FC<{
  keys: { t: number; center: number; span: number }[];
  events: { year: number; at: number; label: string; sub?: string; color?: string; up?: boolean }[];
  title?: string;
}> = ({ keys, events, title }) => {
  const t = useT();
  const { start } = useShot();
  const k = (() => {
    if (t <= keys[0].t) return keys[0];
    const last = keys[keys.length - 1];
    if (t >= last.t) return last;
    let i = 0;
    while (keys[i + 1].t < t) i++;
    const s = Easing.bezier(0.45, 0, 0.25, 1)((t - keys[i].t) / (keys[i + 1].t - keys[i].t));
    return { t, center: keys[i].center + (keys[i + 1].center - keys[i].center) * s, span: Math.exp(Math.log(keys[i].span) + (Math.log(keys[i + 1].span) - Math.log(keys[i].span)) * s) };
  })();
  const X = (y: number) => 960 + ((y - k.center) / k.span) * 1700;
  const Y0 = 600;
  const step = k.span > 300 ? 50 : k.span > 120 ? 10 : k.span > 40 ? 5 : 1;
  const ticks: number[] = [];
  for (let y = Math.ceil((k.center - k.span) / step) * step; y <= k.center + k.span; y += step) ticks.push(y);
  return (
    <Desk tone="paper">
      {title ? <div style={{ position: "absolute", left: 90, top: 70, fontFamily: fonts.label, fontWeight: 700, fontSize: 40, letterSpacing: 10, color: colors.inkSoft, opacity: prog(t, start, 0.5) }}>{title}</div> : null}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={0} y1={Y0} x2={1920} y2={Y0} stroke={colors.ink} strokeWidth={4} />
        {ticks.map((y) => {
          const x = X(y);
          const major = y % (step * 5) === 0 || step === 50;
          return (
            <g key={y}>
              <line x1={x} y1={Y0 - (major ? 22 : 11)} x2={x} y2={Y0 + (major ? 22 : 11)} stroke={colors.ink} strokeWidth={major ? 3 : 2} />
              {major ? <text x={x} y={Y0 + 62} textAnchor="middle" fontFamily={fonts.label} fontSize={28} fill={colors.inkSoft}>{y === 0 ? "BC | AD" : yearLabel(y)}</text> : null}
            </g>
          );
        })}
      </svg>
      {events.map((e, i) => {
        const p = prog(t, e.at, 0.45, Easing.out(Easing.back(1.6)));
        if (p <= 0) return null;
        const x = X(e.year);
        const up = e.up ?? i % 2 === 0;
        const len = 170 + (i % 3) * 40;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: Y0 }}>
            <div style={{ position: "absolute", left: -2, width: 4, top: up ? -len * p : 0, height: len * p, background: e.color ?? colors.red }} />
            <div style={{ position: "absolute", left: -11, top: -11, width: 22, height: 22, borderRadius: 11, background: e.color ?? colors.red, border: `4px solid ${colors.paper}`, scale: String(p) }} />
            <div
              style={{
                position: "absolute", left: 0, top: up ? -len - 10 : len + 10, translate: up ? "-50% -100%" : "-50% 0", opacity: p, whiteSpace: "nowrap", textAlign: "center",
                background: colors.ink, color: colors.paper, padding: "10px 22px", boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
              }}
            >
              <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 40, color: e.color === colors.gold ? colors.gold : "#ff8a7e" }}>{yearLabel(e.year)}</div>
              <div style={{ fontFamily: fonts.label, fontSize: 32, letterSpacing: 2 }}>{e.label}</div>
              {e.sub ? <div style={{ fontFamily: fonts.serifItalic, fontSize: 26, opacity: 0.8 }}>{e.sub}</div> : null}
            </div>
          </div>
        );
      })}
      {events.map((e, i) => <Cue key={i} at={e.at} sfx="pop" vol={0.5} />)}
    </Desk>
  );
};

export type KItem = { at: number; text: string; size?: number; color?: string; font?: "label" | "display" | "type" | "hand"; x?: number; y?: number; out?: number; style?: "slam" | "rise" | "type"; strike?: number };

/** Kinetic typography: words slam / rise / type in on cue. */
export const Kinetic: React.FC<{ items: KItem[]; tone?: "dark" | "paper" | "red" | "night"; shake?: boolean; children?: React.ReactNode; bg?: string }> = ({ items, tone = "dark", shake = true, children, bg }) => {
  const t = useT();
  let sx = 0, sy = 0;
  for (const it of items) {
    if ((it.style ?? "slam") !== "slam") continue;
    const d = t - it.at;
    if (shake && d > 0 && d < 0.3) {
      const a = (1 - d / 0.3) * 14;
      sx += (random(`sx${Math.floor(t * 30)}`) - 0.5) * a;
      sy += (random(`sy${Math.floor(t * 30)}`) - 0.5) * a;
    }
  }
  return (
    <Desk tone={tone}>
      {bg ? <Img src={staticFile(bg)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "blur(18px) brightness(0.32) saturate(0.8)", scale: "1.08" }} /> : null}
      <AbsoluteFill style={{ translate: `${sx}px ${sy}px` }}>
        {items.map((it, i) => {
          const style = it.style ?? "slam";
          const p = prog(t, it.at, style === "slam" ? 0.22 : 0.5, style === "slam" ? Easing.out(Easing.back(1.7)) : Easing.out(Easing.cubic));
          const o = it.out === undefined ? 1 : 1 - prog(t, it.out, 0.3);
          if (p <= 0 || o <= 0) return null;
          const typed = style === "type" ? it.text.slice(0, Math.floor((t - it.at) * 28)) : it.text;
          const sk = it.strike !== undefined ? prog(t, it.strike, 0.35) : 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute", left: it.x ?? 960, top: it.y ?? 540, translate: "-50% -50%", whiteSpace: "nowrap", opacity: Math.min(1, p * 2) * o,
                scale: style === "slam" ? String(interpolate(p, [0, 1], [2.2, 1])) : "1", marginTop: style === "rise" ? (1 - p) * 60 : 0,
                fontFamily: fonts[it.font ?? "label"], fontWeight: it.font === "display" ? 800 : 700, fontSize: it.size ?? 140, letterSpacing: it.font === "display" ? 2 : 8,
                color: it.color ?? (tone === "paper" ? colors.ink : colors.paper), textShadow: tone === "paper" ? undefined : "0 10px 40px rgba(0,0,0,0.6)",
              }}
            >
              {typed}
              {sk > 0 ? <div style={{ position: "absolute", left: -10, right: -10, top: "52%", height: 12, background: colors.red, transformOrigin: "left", transform: `scaleX(${sk}) rotate(-2deg)` }} /> : null}
            </div>
          );
        })}
      </AbsoluteFill>
      {children}
      {items.map((it, i) => ((it.style ?? "slam") === "slam" ? <Cue key={i} at={it.at} sfx="thud" vol={0.55} /> : it.style === "type" ? <TypeCues key={i} at={it.at} chars={it.text.length} cps={28} /> : <Cue key={i} at={it.at} sfx="whoosh_short" vol={0.25} />))}
      {items.map((it, i) => (it.strike !== undefined ? <Cue key={`k${i}`} at={it.strike} sfx="marker" vol={0.5} /> : null))}
    </Desk>
  );
};

/** Burning fuse with sparks across the bottom of the frame (powder keg). */
export const Fuse: React.FC<{ at: number; dur: number; y?: number }> = ({ at, dur, y = 900 }) => {
  const t = useT();
  const p = prog(t, at, dur, (x) => x);
  if (t < at) return null;
  const x0 = 160, x1 = 1760;
  const fx = x1 - (x1 - x0) * p;
  const sparks = Array.from({ length: 26 }, (_, i) => {
    const life = ((t * 3 + random(`f${i}`)) % 1);
    const a = random(`fa${i}${Math.floor(t * 3 + random(`f${i}`))}`) * Math.PI * 2;
    const r = life * 60;
    return { x: fx + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8 - life * 20, o: 1 - life };
  });
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <path d={`M${x0},${y} Q${(x0 + x1) / 2},${y + 30} ${x1},${y}`} stroke="#3b3128" strokeWidth={8} fill="none" strokeDasharray={`${(x1 - x0) * (1 - p) + 5} 4000`} />
      {sparks.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={3 + s.o * 3} fill={i % 3 ? "#ffcf5a" : "#ff7a2a"} opacity={s.o} />)}
      <circle cx={fx} cy={y} r={14} fill="#fff2b0" opacity={0.9} />
      <circle cx={fx} cy={y} r={38} fill="#ffb347" opacity={0.25} />
    </svg>
  );
};

/** Jericho -> Jerusalem elevation profile, drawn as the narrator climbs. */
export const AscentChart: React.FC<{ at: number; dur: number; labelsAt?: number; climbAt?: number }> = ({ at, dur, labelsAt, climbAt }) => {
  const t = useT();
  const { start } = useShot();
  const prof = ascent.profile as [number, number, number, number][];
  const D = prof[prof.length - 1][0];
  const box = { x: 170, y: 200, w: 1580, h: 620 };
  const eMin = -400, eMax = 900;
  const X = (d: number) => box.x + (d / D) * box.w;
  const Y = (e: number) => box.y + box.h - ((e - eMin) / (eMax - eMin)) * box.h;
  const p = prog(t, at, dur, Easing.inOut(Easing.quad));
  const n = Math.max(2, Math.floor(prof.length * p));
  const pts = prof.slice(0, n);
  const line = pts.map((q, i) => `${i ? "L" : "M"}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join("");
  const area = `${line} L${X(pts[pts.length - 1][0])},${Y(eMin)} L${X(0)},${Y(eMin)} Z`;
  const tip = pts[pts.length - 1];
  const marks: [number, string, number][] = [[0, "JERICHO", -1], [0.38, "INN · KHAN EL-AHMAR", 1], [0.82, "BETHANY", 1], [0.93, "MOUNT OF OLIVES", 1], [1, "JERUSALEM", 1]];
  const climb = climbAt ?? at + dur;
  return (
    <Desk tone="paper">
      <div style={{ position: "absolute", left: 170, top: 70, fontFamily: fonts.label, fontWeight: 700, fontSize: 46, letterSpacing: 10, color: colors.ink, opacity: prog(t, start, 0.5) }}>
        THE ROAD UP · JERICHO → JERUSALEM
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="asc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b8946a" />
            <stop offset="1" stopColor="#e9dcbc" />
          </linearGradient>
        </defs>
        <line x1={box.x - 20} x2={box.x + box.w + 20} y1={Y(0)} y2={Y(0)} stroke={colors.water} strokeWidth={3} strokeDasharray="14 10" />
        <text x={box.x + box.w + 10} y={Y(0) - 14} textAnchor="end" fontFamily={fonts.label} fontSize={28} fill={colors.water}>SEA LEVEL · 0 m</text>
        <path d={area} fill="url(#asc)" opacity={0.9} />
        <path d={line} fill="none" stroke={colors.inkSoft} strokeWidth={5} strokeLinejoin="round" />
        {marks.map(([f, label], i) => {
          const q = prof[Math.min(prof.length - 1, Math.round(f * (prof.length - 1)))];
          const v = prog(t, (labelsAt ?? at) + f * dur * (labelsAt ? 0 : 1) + i * (labelsAt ? 0.25 : 0), 0.4);
          if (v <= 0 || q[0] > tip[0] + 0.01) return null;
          return (
            <g key={i} opacity={v}>
              <line x1={X(q[0])} x2={X(q[0])} y1={Y(q[1]) - 14} y2={Y(q[1]) - 90} stroke={colors.ink} strokeWidth={2} />
              <circle cx={X(q[0])} cy={Y(q[1])} r={9} fill={colors.red} stroke={colors.paper} strokeWidth={3} />
              <text x={X(q[0])} y={Y(q[1]) - 104} textAnchor={f === 0 ? "start" : f === 1 ? "end" : "middle"} fontFamily={fonts.label} fontWeight={600} fontSize={28} letterSpacing={2} fill={colors.ink}>{label}</text>
              <text x={X(q[0])} y={Y(q[1]) - 134 + (f === 0 ? 0 : 0)} textAnchor={f === 0 ? "start" : f === 1 ? "end" : "middle"} fontFamily={fonts.type} fontSize={26} fill={colors.red}>{`${q[1] > 0 ? "+" : ""}${Math.round(q[1] / 10) * 10} m`}</text>
            </g>
          );
        })}
        <circle cx={X(tip[0])} cy={Y(tip[1])} r={14} fill={colors.red} stroke={colors.paper} strokeWidth={4} />
      </svg>
      <div style={{ position: "absolute", left: 170, top: 160, textAlign: "left", opacity: prog(t, at, 0.4) }}>
        <div style={{ fontFamily: fonts.label, fontSize: 26, letterSpacing: 6, color: colors.inkSoft }}>ELEVATION</div>
        <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 92, color: tip[1] < 0 ? colors.water : colors.red, fontVariantNumeric: "tabular-nums" }}>
          {tip[1] > 0 ? "+" : "−"}{Math.abs(Math.round(tip[1]))} m
        </div>
      </div>
      {t > climb ? (
        <div style={{ position: "absolute", left: X(D * 0.55), top: Y(250), translate: "-50% -50%", opacity: prog(t, climb, 0.4), rotate: "-24deg" }}>
          <div style={{ fontFamily: fonts.hand, fontWeight: 700, fontSize: 84, color: colors.red }}>≈ 1,000 m climb!</div>
        </div>
      ) : null}
      <Cue at={at} sfx="riser" vol={0.35} />
      {t > climb ? null : null}
      <Cue at={climb} sfx="marker" vol={0.5} />
    </Desk>
  );
};

/** Herod's family: who was executed, who inherited. */
export const FamilyTree: React.FC<{ at: number; xAt: number[]; heirsAt: number; mariamneX?: number }> = ({ at, xAt, heirsAt, mariamneX }) => {
  const t = useT();
  const { start } = useShot();
  const sons = [
    { n: "ANTIPATER", x: 300, dead: 0 },
    { n: "ALEXANDER", x: 560, dead: 1 },
    { n: "ARISTOBULUS", x: 820, dead: 2 },
    { n: "ARCHELAUS", x: 1100, heir: "#c8302a" },
    { n: "ANTIPAS", x: 1380, heir: "#2f6f5f" },
    { n: "PHILIP", x: 1640, heir: "#c99a2e" },
  ];
  const node = (label: string, x: number, y: number, v: number, extra?: React.ReactNode, color?: string) => (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -50%", opacity: v, scale: String(0.8 + v * 0.2) }}>
      <div style={{ background: color ?? colors.ink, color: colors.paper, fontFamily: fonts.label, fontWeight: 600, fontSize: 34, letterSpacing: 3, padding: "10px 22px", boxShadow: "0 8px 20px rgba(0,0,0,0.3)", whiteSpace: "nowrap" }}>{label}</div>
      {extra}
    </div>
  );
  const X = (p: number) =>
    p > 0 ? (
      <svg width={220} height={120} style={{ position: "absolute", left: "50%", top: "50%", translate: "-50% -50%", overflow: "visible" }}>
        <path d={`M20,10 L${20 + 180 * Math.min(1, p * 2)},${10 + 100 * Math.min(1, p * 2)}`} stroke={colors.red} strokeWidth={12} strokeLinecap="round" />
        {p > 0.5 ? <path d={`M200,10 L${200 - 180 * (p - 0.5) * 2},${10 + 100 * (p - 0.5) * 2}`} stroke={colors.red} strokeWidth={12} strokeLinecap="round" /> : null}
      </svg>
    ) : null;
  return (
    <Desk tone="paper">
      <div style={{ position: "absolute", left: 90, top: 60, fontFamily: fonts.label, fontWeight: 700, fontSize: 40, letterSpacing: 10, color: colors.inkSoft, opacity: prog(t, start, 0.5) }}>HOUSE OF HEROD</div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={`M960,330 L960,440 M300,440 L1640,440 ${sons.map((s) => `M${s.x},440 L${s.x},560`).join(" ")}`} stroke={colors.inkSoft} strokeWidth={4} fill="none" strokeDasharray={`${prog(t, at + 0.4, 1) * 3000} 4000`} />
      </svg>
      {node("HEROD THE GREAT", 960, 290, prog(t, at, 0.4), <div style={{ textAlign: "center", fontFamily: fonts.type, fontSize: 26, marginTop: 8 }}>KING OF JUDEA · 37–4 BC</div>)}
      {mariamneX !== undefined ? node("MARIAMNE (WIFE)", 1450, 290, prog(t, at + 0.3, 0.4), X(prog(t, mariamneX, 0.35))) : null}
      {sons.map((s, i) => {
        const v = prog(t, at + 0.9 + i * 0.12, 0.4);
        const xp = s.dead !== undefined ? prog(t, xAt[s.dead] ?? 1e9, 0.35) : 0;
        const hv = s.heir ? prog(t, heirsAt + (i - 3) * 0.35, 0.4) : 0;
        return (
          <React.Fragment key={s.n}>
            {node(s.n, s.x, 600, v * (xp > 0 ? 1 - xp * 0.45 : 1), X(xp), hv > 0 ? s.heir : undefined)}
            {s.heir && hv > 0 ? (
              <div style={{ position: "absolute", left: s.x, top: 680, translate: "-50% 0", opacity: hv, fontFamily: fonts.type, fontSize: 30, color: s.heir, textAlign: "center" }}>
                {s.n === "ARCHELAUS" ? "JUDEA · SAMARIA" : s.n === "ANTIPAS" ? "GALILEE · PEREA" : "NORTH-EAST"}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
      {xAt.map((a, i) => <Cue key={i} at={a} sfx="stamp" vol={0.55} />)}
      {mariamneX !== undefined ? <Cue at={mariamneX} sfx="stamp" vol={0.55} /> : null}
      {[0, 1, 2].map((i) => <Cue key={`h${i}`} at={heirsAt + i * 0.35} sfx="pop" vol={0.5} />)}
    </Desk>
  );
};

/** Clock widget for the night of the arrest (keys: chapter time -> clock hour). */
export const NightClock: React.FC<{ keys: { t: number; hour: number; label: string }[]; at?: number }> = ({ keys, at }) => {
  const t = useT();
  const { start } = useShot();
  const v = prog(t, at ?? start, 0.5);
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[Math.min(keys.length - 1, i + 1)];
  const s = b.t > a.t ? Easing.inOut(Easing.cubic)(Math.max(0, Math.min(1, (t - (b.t - 1.2)) / 1.2))) : 0;
  const hour = a.hour + (b.hour - a.hour) * s;
  const label = s > 0.5 ? b.label : a.label;
  const ang = ((hour % 12) / 12) * 360;
  const mang = (hour % 1) * 360 + s * 360 * Math.max(1, Math.abs(b.hour - a.hour));
  return (
    <div style={{ position: "absolute", right: 60, top: 50, display: "flex", alignItems: "center", gap: 22, opacity: v, background: "rgba(8,10,16,0.82)", padding: "16px 28px 16px 18px", borderLeft: `5px solid ${colors.gold}` }}>
      <svg width={110} height={110} viewBox="-55 -55 110 110">
        <circle r={50} fill="#efe6d2" stroke={colors.gold} strokeWidth={4} />
        {Array.from({ length: 12 }, (_, k) => <line key={k} x1={0} y1={-42} x2={0} y2={-36} stroke={colors.ink} strokeWidth={3} transform={`rotate(${k * 30})`} />)}
        <line x1={0} y1={0} x2={0} y2={-26} stroke={colors.ink} strokeWidth={6} strokeLinecap="round" transform={`rotate(${ang})`} />
        <line x1={0} y1={0} x2={0} y2={-38} stroke={colors.red} strokeWidth={3} strokeLinecap="round" transform={`rotate(${mang})`} />
        <circle r={5} fill={colors.ink} />
      </svg>
      <div>
        <div style={{ fontFamily: fonts.label, fontSize: 22, letterSpacing: 6, color: "rgba(239,230,210,0.6)" }}>APPROX. TIME</div>
        <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 48, color: colors.paper, letterSpacing: 2 }}>{label}</div>
      </div>
      {keys.slice(1).map((k, j) => <Cue key={j} at={k.t - 1.2} sfx="tick" vol={0.6} />)}
    </div>
  );
};

/** Lower-third label strip (place / date / source). */
export const LowerThird: React.FC<{ at: number; text: string; sub?: string; out?: number }> = ({ at, text, sub, out }) => {
  const t = useT();
  const p = prog(t, at, 0.5, Easing.out(Easing.cubic));
  const o = out === undefined ? 1 : 1 - prog(t, out, 0.4);
  if (p <= 0 || o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 80, bottom: 90, opacity: o, clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }}>
      <div style={{ background: colors.red, color: colors.paper, fontFamily: fonts.label, fontWeight: 700, fontSize: 42, letterSpacing: 5, padding: "8px 22px", display: "inline-block" }}>{text}</div>
      {sub ? <div style={{ background: colors.ink, color: colors.paper, fontFamily: fonts.type, fontSize: 28, padding: "6px 22px", marginTop: 4, width: "fit-content" }}>{sub}</div> : null}
    </div>
  );
};

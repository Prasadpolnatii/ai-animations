/** Editorial cards and simple diagrams used by chapters 2–14 and the outro. */
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { assets, timeline } from "../data";
import { sec2f } from "../lib/cues";
import { C, F, RATING } from "../theme";
import { clamp, easeOut, Kicker, Reveal } from "./primitives";
import { IllustrationTag } from "./editorial";
import { Voice, VoiceBadge } from "./VoiceBadge";

/** Big left-column statement (keeps the right third free for scripture / meter cards). */
export const Statement: React.FC<{
  inF?: number;
  outF?: number;
  kicker?: string;
  text: string;
  sub?: string;
  subF?: number;
  voice?: Voice;
  origin?: string;
  size?: number;
  width?: number;
  center?: boolean;
  italic?: boolean;
}> = ({ inF = 6, outF, kicker, text, sub, subF, voice, origin, size = 78, width = 1050, center = false, italic = false }) => (
  <div
    style={{
      position: "absolute",
      left: center ? (1920 - width) / 2 : 120,
      top: 540,
      translate: "0px -50%",
      width,
      textAlign: center ? "center" : "left",
    }}
  >
    <Reveal inF={inF} outF={outF}>
      {voice ? (
        <div style={{ marginBottom: 22 }}>
          <VoiceBadge voice={voice} origin={origin} size={22} />
        </div>
      ) : null}
      {kicker ? <Kicker size={24} style={{ marginBottom: 12 }}>{kicker}</Kicker> : null}
      <div
        style={{
          fontFamily: italic ? F.serifItalic : F.serif,
          fontStyle: italic ? "italic" : "normal",
          fontWeight: 600,
          fontSize: size,
          lineHeight: 1.08,
          letterSpacing: "-0.005em",
          color: C.ink,
          textShadow: "0 2px 18px rgba(0,0,0,0.75)",
          textWrap: "balance",
        }}
      >
        {text}
      </div>
    </Reveal>
    {sub ? (
      <Reveal inF={subF ?? inF + 12} outF={outF}>
        <div style={{ fontFamily: F.sans, fontWeight: 400, fontSize: 32, lineHeight: 1.38, color: C.inkDim, marginTop: 24, textShadow: "0 1px 10px rgba(0,0,0,0.8)", textWrap: "pretty" }}>{sub}</div>
      </Reveal>
    ) : null}
  </div>
);

/** Darkens the left of the frame so a Statement / NoteList reads over a photo. */
export const LeftShade: React.FC<{ strength?: number }> = ({ strength = 0.9 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(90deg, rgba(11,10,9,${strength}) 0%, rgba(11,10,9,${strength * 0.75}) 45%, rgba(11,10,9,0.15) 80%)` }} />
);

type Mark = "check" | "cross" | "q" | "dot";
const MarkIcon: React.FC<{ mark: Mark; a: number }> = ({ mark, a }) => {
  const color = mark === "check" ? C.green : mark === "cross" ? C.enemy : mark === "q" ? C.yellow : C.brass;
  return (
    <svg width="46" height="46" viewBox="0 0 46 46" style={{ flex: "none" }}>
      <circle cx="23" cy="23" r="21" fill="none" stroke={color} strokeWidth="2.5" />
      {mark === "check" ? (
        <path d="M13 24 L20 31 L34 15" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray="40" strokeDashoffset={40 * (1 - a)} />
      ) : mark === "cross" ? (
        <path d="M15 15 L31 31 M31 15 L15 31" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray="46" strokeDashoffset={46 * (1 - a)} />
      ) : mark === "q" ? (
        <text x="23" y="31" textAnchor="middle" fontFamily={F.serif} fontWeight={700} fontSize="26" fill={color}>?</text>
      ) : (
        <circle cx="23" cy="23" r="6" fill={color} />
      )}
    </svg>
  );
};

/** Short points that appear on the spoken phrase. */
export const NoteList: React.FC<{
  kicker?: string;
  title?: string;
  items: Array<{ inF: number; text: string; mark?: Mark }>;
  top?: number;
  width?: number;
}> = ({ kicker, title, items, top = 230, width = 1000 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 120, top, width }}>
      {kicker || title ? (
        <Reveal inF={4}>
          {kicker ? <Kicker size={24}>{kicker}</Kicker> : null}
          {title ? <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 70, color: C.ink, marginTop: 8, lineHeight: 1.05 }}>{title}</div> : null}
        </Reveal>
      ) : null}
      {items.map((it, i) => {
        const a = interpolate(f, [it.inF, it.inF + 12], [0, 1], { ...clamp, easing: easeOut });
        return (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 26, marginTop: i === 0 && (kicker || title) ? 46 : 26, opacity: a, translate: `${(1 - a) * 20}px 0px` }}>
            <MarkIcon mark={it.mark ?? "dot"} a={a} />
            <div style={{ fontFamily: F.sans, fontWeight: 400, fontSize: 38, lineHeight: 1.3, color: C.ink, textShadow: "0 1px 10px rgba(0,0,0,0.8)", textWrap: "pretty" }}>{it.text}</div>
          </div>
        );
      })}
    </div>
  );
};

/** Letters that light up one by one on spoken frames (e.g. B-Y-T-D-W-D). */
export const LetterReveal: React.FC<{
  letters: Array<{ glyph: string; latin: string; f: number }>;
  font: string;
  readingF: number;
  reading: string;
  note: string;
}> = ({ letters, font, readingF, reading, note }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ padding: "40px 70px 46px", background: C.panel, border: `1px solid ${C.hair}`, borderTop: `3px solid ${C.enemy}`, textAlign: "center" }}>
        <Kicker size={20} color={C.muted}>Read right to left · typeset</Kicker>
        <div style={{ display: "flex", flexDirection: "row-reverse", gap: 34, marginTop: 20, justifyContent: "center" }}>
          {letters.map((l, i) => {
            const a = interpolate(f, [l.f - 3, l.f + 6], [0.15, 1], clamp);
            return (
              <div key={i} style={{ textAlign: "center", opacity: a }}>
                <div style={{ fontFamily: font, fontSize: 150, lineHeight: 1.1, color: C.ink, textShadow: a > 0.9 ? `0 0 26px ${C.brass}` : "none" }}>{l.glyph}</div>
                <div style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 36, color: C.brass, marginTop: 6 }}>{l.latin}</div>
              </div>
            );
          })}
        </div>
        <Reveal inF={readingF}>
          <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 72, color: C.ink, marginTop: 26 }}>{reading}</div>
          <div style={{ fontFamily: F.sans, fontSize: 28, color: C.inkDim, marginTop: 8 }}>{note}</div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** A quotation from a written source that isn't in timeline.quotes (e.g. Tacitus). */
export const SourceCard: React.FC<{ inF: number; voice: Voice; origin: string; text: string; source: string; width?: number }> = ({
  inF,
  voice,
  origin,
  text,
  source,
  width = 1100,
}) => (
  <Reveal inF={inF} style={{ position: "absolute", left: 120, top: 540, translate: "0px -50%", width }}>
    <div style={{ padding: "44px 56px 48px", background: "linear-gradient(160deg, #2a2723 0%, #1d1b18 55%, #171512 100%)", border: "1px solid rgba(237,230,216,0.12)", boxShadow: "0 40px 100px rgba(0,0,0,0.7)" }}>
      <VoiceBadge voice={voice} origin={origin} size={20} />
      <div style={{ fontFamily: F.serif, fontWeight: 500, fontSize: 48, lineHeight: 1.26, color: C.ink, marginTop: 32, textIndent: "-0.42em", textWrap: "pretty" }}>“{text}”</div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 30 }}>
        <div style={{ width: 46, height: 2, background: C.enemy }} />
        <div style={{ fontFamily: F.sans, fontWeight: 400, fontSize: 24, letterSpacing: "0.02em", color: C.inkDim }}>{source}</div>
      </div>
    </div>
  </Reveal>
);

/** Two dates on one bar, with the gap between them called out. */
export const YearsBar: React.FC<{
  title: string;
  a: { label: string; year: string; inF: number };
  b: { label: string; year: string; inF: number };
  gap: { text: string; inF: number };
}> = ({ title, a, b, gap }) => {
  const f = useCurrentFrame();
  // the bar draws between whichever date is spoken first and the other one
  const lo = Math.min(a.inF, b.inF);
  const hi = Math.max(a.inF, b.inF, lo + 1);
  const p = interpolate(f, [lo, hi], [0, 1], { ...clamp, easing: easeOut });
  const g = interpolate(f, [gap.inF, gap.inF + 14], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div style={{ position: "absolute", left: 120, top: 300, width: 1680 }}>
      <Reveal inF={4}>
        <Kicker size={24}>{title}</Kicker>
      </Reveal>
      <div style={{ position: "relative", height: 280, marginTop: 40 }}>
        <div style={{ position: "absolute", top: 120, left: 40, height: 4, width: 1600 * p, background: C.brass }} />
        {[{ ...a, x: 40 }, { ...b, x: 1640 }].map((m, i) => {
          const o = interpolate(f, [m.inF, m.inF + 12], [0, 1], clamp);
          return (
            <div key={i} style={{ position: "absolute", left: m.x, top: 0, width: 640, opacity: o, translate: i ? "-100% 0px" : "0px 0px", textAlign: i ? "right" : "left" }}>
              <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 64, color: C.ink }}>{m.year}</div>
              <div style={{ width: 22, height: 22, borderRadius: 11, background: C.ink, marginTop: 18, marginLeft: i ? "auto" : 0 }} />
              <div style={{ fontFamily: F.sans, fontSize: 30, color: C.inkDim, marginTop: 22, maxWidth: 620 }}>{m.label}</div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 840, top: 150, translate: "-50% 0px", opacity: g, fontFamily: F.serif, fontWeight: 600, fontSize: 52, color: C.brass, textAlign: "center" }}>
          {gap.text}
        </div>
      </div>
    </div>
  );
};

/** Typeset inscription with scholars' restorations in brackets, dimmed. */
export const InscriptionCard: React.FC<{ inF: number; kicker: string; lines: string[]; note: string; font?: string; size?: number }> = ({
  inF,
  kicker,
  lines,
  note,
  font = F.serif,
  size = 76,
}) => (
  <Reveal inF={inF} style={{ position: "absolute", left: 120, top: 540, translate: "0px -50%", width: 980 }}>
    <div style={{ padding: "40px 52px 44px", background: C.panel, border: `1px solid ${C.hair}`, borderTop: `3px solid ${C.enemy}` }}>
      <Kicker size={20} color={C.muted}>{kicker}</Kicker>
      <div style={{ marginTop: 18 }}>
        {lines.map((l, i) => (
          <div key={i} style={{ fontFamily: font, fontWeight: 600, fontSize: size, letterSpacing: 6, lineHeight: 1.2, color: C.ink }}>
            {l.split(/(\[[^\]]*\])/).map((part, k) =>
              part.startsWith("[") ? (
                <span key={k} style={{ color: "rgba(237,230,216,0.32)" }}>{part}</span>
              ) : (
                <span key={k}>{part}</span>
              ),
            )}
          </div>
        ))}
      </div>
      <div style={{ fontFamily: F.sans, fontSize: 26, color: C.inkDim, marginTop: 18 }}>{note}</div>
    </div>
  </Reveal>
);

/** Plain-text table: two sources, two numbers, and whether they match. */
export const TributeCompare: React.FC<{
  rows: Array<{ label: string; a: string; b: string; match: boolean; inA: number; inB: number; inV: number }>;
  heads: [string, string];
}> = ({ rows, heads }) => {
  const f = useCurrentFrame();
  const cell: React.CSSProperties = { fontFamily: F.serif, fontWeight: 600, fontSize: 58, color: C.ink };
  return (
    <div style={{ position: "absolute", left: 120, top: 250, width: 960 }}>
      <Reveal inF={4}>
        <Kicker size={24}>Hezekiah's tribute</Kicker>
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 70, color: C.ink, marginTop: 8 }}>Two records, two numbers</div>
      </Reveal>
      <div style={{ display: "grid", gridTemplateColumns: "180px 1fr 1fr 70px", columnGap: 30, rowGap: 34, marginTop: 50, alignItems: "center" }}>
        <div />
        <Kicker size={20} color={C.enemy}>{heads[0]}</Kicker>
        <Kicker size={20}>{heads[1]}</Kicker>
        <div />
        {rows.map((r, i) => {
          const a = interpolate(f, [r.inA, r.inA + 10], [0, 1], clamp);
          const b = interpolate(f, [r.inB, r.inB + 10], [0, 1], clamp);
          const v = interpolate(f, [r.inV, r.inV + 10], [0, 1], clamp);
          return (
            <React.Fragment key={i}>
              <div style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 34, color: C.inkDim, opacity: a }}>{r.label}</div>
              <div style={{ ...cell, opacity: a }}>{r.a}</div>
              <div style={{ ...cell, opacity: b }}>{r.b}</div>
              <div style={{ opacity: v, fontFamily: F.sans, fontWeight: 600, fontSize: 52, color: r.match ? C.green : C.yellow }}>{r.match ? "=" : "≠"}</div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

/** Simplified plan of Hezekiah's Tunnel: Gihon → S-curve → Pool of Siloam. Not to scale. */
export const TunnelDiagram: React.FC<{ drawF: number; drawDur: number; lengthF: number }> = ({ drawF, drawDur, lengthF }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [drawF, drawF + drawDur], [0, 1], { ...clamp, easing: easeOut });
  const flow = (f / 2) % 40;
  const lab = (x: number, y: number, t: string, inF: number, color: string = C.ink, anchor: "start" | "end" | "middle" = "start") => (
    <text x={x} y={y} fill={color} fontFamily={F.sans} fontWeight={600} fontSize={30} textAnchor={anchor} opacity={interpolate(f, [inF, inF + 12], [0, 1], clamp)}>
      {t}
    </text>
  );
  const tunnel = "M 790 300 C 700 330 760 420 690 470 C 610 530 700 600 620 660 C 560 705 600 770 520 820";
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 35% 50%, #1b1814, ${C.bg} 70%)` }}>
      <svg width={1920} height={1080}>
        {/* the ridge of the City of David */}
        <path d="M 610 170 C 760 200 820 330 800 470 C 785 600 720 760 560 900 C 470 860 450 760 470 640 C 490 500 520 330 610 170 Z" fill="rgba(201,164,92,0.10)" stroke="rgba(201,164,92,0.5)" strokeWidth={2} strokeDasharray="8 6" />
        {/* Kidron valley */}
        <path d="M 900 120 C 880 360 870 620 700 980" fill="none" stroke="rgba(143,179,196,0.25)" strokeWidth={26} strokeLinecap="round" />
        <path d={tunnel} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={16} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 1`} />
        <path d={tunnel} fill="none" stroke={C.judah} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 1`} />
        {p > 0.98 ? <path d={tunnel} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={3} strokeDasharray="6 34" strokeDashoffset={-flow} /> : null}
        <circle cx={790} cy={300} r={18} fill={C.judah} />
        <circle cx={520} cy={820} r={30} fill="rgba(143,179,196,0.35)" stroke={C.judah} strokeWidth={3} />
        {lab(830, 292, "Gihon Spring", drawF - 30)}
        {lab(830, 330, "outside the walls", drawF - 30, C.inkDim)}
        {lab(470, 880, "Pool of Siloam", drawF + drawDur - 10, C.ink, "end")}
        {lab(920, 140, "Kidron Valley", drawF - 30, C.muted)}
        {lab(560, 560, "City of David", drawF - 30, C.brass, "end")}
        <g opacity={interpolate(f, [lengthF, lengthF + 12], [0, 1], clamp)}>
          <text x={800} y={600} fill={C.brass} fontFamily={F.serif} fontWeight={600} fontSize={64}>≈ 533 m</text>
          <text x={800} y={642} fill={C.inkDim} fontFamily={F.sans} fontSize={28}>through solid rock, curving like a snake</text>
        </g>
      </svg>
      <IllustrationTag label="Diagram" note="simplified plan, not to scale" />
    </AbsoluteFill>
  );
};

/** Line drawing of a royal bulla: inscription in Paleo-Hebrew around a winged sun. */
export const SealIllustration: React.FC<{ inF: number; readF: number }> = ({ inF, readF }) => {
  const f = useCurrentFrame();
  const draw = interpolate(f, [inF, inF + 50], [0, 1], { ...clamp, easing: easeOut });
  const read = interpolate(f, [readF, readF + 14], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 38% 50%, #1d1a15, ${C.bg} 70%)` }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <g transform="translate(560 520)">
          <ellipse rx={330} ry={290} fill="rgba(160,110,70,0.08)" stroke={C.brass} strokeWidth={4} pathLength={1} strokeDasharray={`${draw} 1`} />
          <ellipse rx={300} ry={262} fill="none" stroke="rgba(201,164,92,0.4)" strokeWidth={2} pathLength={1} strokeDasharray={`${draw} 1`} />
          <line x1={-250} y1={-70} x2={250} y2={-70} stroke="rgba(201,164,92,0.55)" strokeWidth={2} opacity={draw} />
          <line x1={-250} y1={95} x2={250} y2={95} stroke="rgba(201,164,92,0.55)" strokeWidth={2} opacity={draw} />
          {/* winged sun */}
          <g opacity={draw} stroke={C.brass} strokeWidth={4} fill="none" strokeLinecap="round">
            <circle cx={0} cy={12} r={30} />
            {[0, 1, 2].map((k) => (
              <React.Fragment key={k}>
                <path d={`M -36 ${0 + k * 12} C -110 ${-30 + k * 16} -170 ${-10 + k * 20} -${200 - k * 30} ${26 + k * 10}`} />
                <path d={`M 36 ${0 + k * 12} C 110 ${-30 + k * 16} 170 ${-10 + k * 20} ${200 - k * 30} ${26 + k * 10}`} />
              </React.Fragment>
            ))}
          </g>
        </g>
      </svg>
      <div style={{ position: "absolute", left: 560, top: 520, translate: "-50% -50%", textAlign: "center", width: 620, opacity: draw }}>
        <div style={{ fontFamily: F.phoenician, fontSize: 64, color: C.ink, direction: "rtl", marginBottom: 170 }}>𐤋𐤇𐤆𐤒𐤉𐤄𐤅 𐤀𐤇𐤆</div>
        <div style={{ fontFamily: F.phoenician, fontSize: 64, color: C.ink, direction: "rtl" }}>𐤌𐤋𐤊 𐤉𐤄𐤃𐤄</div>
      </div>
      <div style={{ position: "absolute", left: 1000, top: 540, translate: "0px -50%", width: 780, opacity: read }}>
        <Kicker size={22}>The king's seal · found 2015, Jerusalem</Kicker>
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 62, lineHeight: 1.12, color: C.ink, marginTop: 14 }}>
          “Belonging to Hezekiah, son of Ahaz, king of Judah”
        </div>
        <div style={{ fontFamily: F.sans, fontSize: 28, color: C.inkDim, marginTop: 20 }}>Clay seal impression, smaller than a fingernail</div>
      </div>
      <IllustrationTag note="line drawing after the published bulla; letters typeset — no free photo exists" />
    </AbsoluteFill>
  );
};

/** Calendar conversion card. */
export const CalendarCard: React.FC<{ inF: number; convF: number }> = ({ inF, convF }) => {
  const f = useCurrentFrame();
  const c = interpolate(f, [convF, convF + 14], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div style={{ position: "absolute", left: 120, top: 540, translate: "0px -50%", display: "flex", alignItems: "center", gap: 60 }}>
      <Reveal inF={inF}>
        <div style={{ padding: "36px 46px", background: C.panel, borderTop: `3px solid ${C.enemy}`, width: 560 }}>
          <Kicker size={20} color={C.enemy}>Babylonian Chronicle</Kicker>
          <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 72, color: C.ink, marginTop: 10 }}>2 Adar</div>
          <div style={{ fontFamily: F.sans, fontSize: 30, color: C.inkDim, marginTop: 6 }}>7th year of Nebuchadnezzar</div>
        </div>
      </Reveal>
      <div style={{ fontFamily: F.serif, fontSize: 90, color: C.brass, opacity: c }}>→</div>
      <div style={{ opacity: c, translate: `${(1 - c) * 24}px 0px` }}>
        <div style={{ padding: "36px 46px", background: C.panel, borderTop: `3px solid ${C.brass}`, width: 560 }}>
          <Kicker size={20}>Our calendar</Kicker>
          <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 72, color: C.ink, marginTop: 10 }}>mid-March</div>
          <div style={{ fontFamily: F.sans, fontSize: 30, color: C.inkDim, marginTop: 6 }}>597 BC · Jerusalem falls the first time</div>
        </div>
      </div>
    </div>
  );
};

/** Simplified side view: nail through the heel bone, with the wooden plaque. Not to scale. */
export const HeelDiagram: React.FC<{ inF: number; bentF: number; plaqueF: number }> = ({ inF, bentF, plaqueF }) => {
  const f = useCurrentFrame();
  const a = interpolate(f, [inF, inF + 20], [0, 1], { ...clamp, easing: easeOut });
  const bent = interpolate(f, [bentF, bentF + 14], [0, 1], clamp);
  const pl = interpolate(f, [plaqueF, plaqueF + 14], [0, 1], clamp);
  const lab = (x: number, y: number, t: string, o: number, sub?: string) => (
    <g opacity={o}>
      <text x={x} y={y} fill={C.ink} fontFamily={F.sans} fontWeight={600} fontSize={32}>{t}</text>
      {sub ? <text x={x} y={y + 38} fill={C.inkDim} fontFamily={F.sans} fontSize={26}>{sub}</text> : null}
    </g>
  );
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 40% 50%, #1b1814, ${C.bg} 70%)` }}>
      <svg width={1920} height={1080} style={{ opacity: a }}>
        {/* upright (olive wood) */}
        <rect x={1060} y={150} width={90} height={800} fill="rgba(120,90,60,0.35)" stroke="rgba(201,164,92,0.5)" strokeWidth={2} />
        {/* heel bone (simplified) */}
        <path d="M 620 430 C 700 380 860 390 900 470 C 930 540 900 640 820 660 C 720 690 600 650 580 570 C 565 510 575 460 620 430 Z" fill="rgba(226,214,190,0.22)" stroke={C.ink} strokeWidth={3} />
        {/* plaque between nail head and bone */}
        <rect x={545} y={470} width={26} height={150} fill={`rgba(150,110,70,${0.7 * pl})`} stroke={`rgba(201,164,92,${pl})`} strokeWidth={2} />
        {/* nail */}
        <rect x={505} y={505} width={20} height={80} rx={4} fill="#9a9a96" />
        <rect x={525} y={537} width={560 - 0} height={16} fill="#8c8c88" />
        <path d={`M 1085 537 L ${1140 + 40 * bent} ${520 - 60 * bent} L ${1150 + 40 * bent} ${532 - 60 * bent} L 1085 553 Z`} fill="#8c8c88" />
        {lab(470, 300, "Iron nail · about 11.5 cm", 1)}
        {lab(1180, 420, "Tip bent", bent, "probably struck a knot")}
        {lab(250, 700, "Wooden plaque", pl, "stopped the foot tearing free")}
        {lab(640, 760, "Right heel bone", 1)}
      </svg>
      <IllustrationTag label="Diagram" note="simplified, not to scale" />
    </AbsoluteFill>
  );
};

/** All 14 objects with their Evidence Meter colour, lighting up in turn. */
export const RecapWall: React.FC<{ inF: number; step: number }> = ({ inF, step }) => {
  const f = useCurrentFrame();
  const items: Array<{ id: string; name: string; sec: string }> = [
    { id: "mesha_full", name: "Mesha Stele", sec: "ch01_mesha" },
    { id: "obelisk", name: "Black Obelisk", sec: "ch02_black_obelisk" },
    { id: "teldan_stele", name: "Tel Dan Stele", sec: "ch03_tel_dan" },
    { id: "tunnel", name: "Hezekiah's Tunnel", sec: "ch04_hezekiah" },
    { id: "lachish_relief_a", name: "Lachish Reliefs", sec: "ch05_lachish_reliefs" },
    { id: "taylor_prism", name: "Sennacherib's Prism", sec: "ch06_sennacherib_prism" },
    { id: "ketef_hinnom", name: "Ketef Hinnom", sec: "ch07_ketef_hinnom" },
    { id: "bab_chronicle", name: "Babylonian Chronicle", sec: "ch08_babylon_chronicle" },
    { id: "jehoiachin", name: "Jehoiachin Tablets", sec: "ch09_jehoiachin" },
    { id: "cyrus", name: "Cyrus Cylinder", sec: "ch10_cyrus" },
    { id: "isaiah_53", name: "Dead Sea Scrolls", sec: "ch11_dead_sea_scrolls" },
    { id: "caiaphas", name: "Caiaphas Ossuary", sec: "ch12_caiaphas" },
    { id: "pilate", name: "Pilate Stone", sec: "ch13_pilate" },
    { id: "heel", name: "Yehohanan", sec: "ch14_yehohanan" },
  ];
  return (
    <AbsoluteFill style={{ padding: "120px 110px", background: C.bg }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 22 }}>
        {items.map((it, i) => {
          const a = interpolate(f, [inF + i * step, inF + i * step + 10], [0, 1], { ...clamp, easing: easeOut });
          const ratings = timeline.evidence_meter.filter((m) => m.section === it.sec).map((m) => m.rating);
          return (
            <div key={it.id} style={{ opacity: a, translate: `0px ${(1 - a) * 18}px` }}>
              <div style={{ height: 300, overflow: "hidden", border: `1px solid ${C.hair}` }}>
                <Img src={staticFile(assets[it.id].src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
                {ratings.map((r, k) => (
                  <div key={k} style={{ flex: 1, height: 8, borderRadius: 2, background: RATING[r].color }} />
                ))}
              </div>
              <div style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 22, color: C.ink, marginTop: 10, lineHeight: 1.2 }}>{it.name}</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 110, bottom: 100, display: "flex", gap: 40, fontFamily: F.sans, fontSize: 24, color: C.inkDim }}>
        <span><span style={{ color: C.green }}>■</span> Confirmed</span>
        <span><span style={{ color: C.yellow }}>■</span> Solid · one detail debated</span>
        <span style={{ color: C.muted }}>Photos: credited in each chapter · Wikimedia Commons</span>
      </div>
    </AbsoluteFill>
  );
};

export const EndCard: React.FC<{ askF: number; opts: Array<{ f: number; text: string }>; thanksF: number }> = ({ askF, opts, thanksF }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #1d1a15, ${C.bg} 70%)`, padding: "150px 160px" }}>
    <Reveal inF={askF}>
      <Kicker size={26}>Tell me in the comments</Kicker>
      <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 92, color: C.ink, marginTop: 10 }}>Which object surprised you most?</div>
    </Reveal>
    <Reveal inF={opts[0]?.f ?? askF} style={{ marginTop: 70 }}>
      <Kicker size={24} color={C.inkDim}>Vote for Part 2</Kicker>
    </Reveal>
    <div style={{ display: "flex", gap: 30, marginTop: 24 }}>
      {opts.map((o, i) => (
        <Reveal key={i} inF={o.f} style={{ flex: 1 }}>
          <div style={{ padding: "32px 36px", background: C.panel, borderTop: `3px solid ${C.brass}`, height: 190 }}>
            <div style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 26, color: C.brass }}>{i + 1}</div>
            <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 46, color: C.ink, marginTop: 8, lineHeight: 1.1 }}>{o.text}</div>
          </div>
        </Reveal>
      ))}
    </div>
    <Reveal inF={thanksF} style={{ marginTop: 70 }}>
      <div style={{ fontFamily: F.serifItalic, fontStyle: "italic", fontSize: 56, color: C.brass }}>Thanks for watching.</div>
    </Reveal>
  </AbsoluteFill>
);

/** Frames for each token of a phrase (for letter-by-letter reveals). */
export const tokenFrames = (chapterFrame: number, words: Array<{ t0: number }>) => words.map((w) => sec2f(w.t0) - chapterFrame);

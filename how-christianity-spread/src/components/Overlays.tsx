import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C } from "../data";
import { body, display } from "../fonts";
import { CAPTIONS, Caption as CaptionT, EST, IconName, SCRIPTURE_CARDS, Tag, YEARS } from "../scenes";
import { CARD_FRAMES, CHAPTERS, GOLD, HEIGHT, WIDTH, chapterAt } from "../timeline";

// The film's 2D layer over the map: the HUD (chapter kicker, year counter, est. line, the 2,000-year
// ruler), the caption pills with their SCRIPTURE / HISTORY chips, the chapter cards and the
// scripture cards. Motion: cards in over 14 frames with (0.16, 1, 0.3, 1), rising 40 px; out in 9.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const cardIn = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = (frame: number, from: number, to: number) => {
  const i = interpolate(frame, [from, from + 14], [0, 1], { ...clamp, easing: cardIn });
  const o = interpolate(frame, [to - 9, to], [1, 0], clamp);
  return { op: Math.min(i, o), rise: (1 - i) * 40 };
};
const SIDE = 64;

// ---------- Icons (code-drawn, 48 px, gold line on navy) ----------
export const Icon: React.FC<{ name: IconName; size?: number; color?: string }> = ({ name, size = 48, color = GOLD }) => {
  const p = { fill: "none", stroke: color, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      {name === "cross" ? (
        <path {...p} d="M24 8 V40 M14 18 H34" strokeWidth={3} />
      ) : name === "water" ? (
        <>
          <path {...p} d="M24 8 C30 18 35 24 35 30 A11 11 0 0 1 13 30 C13 24 18 18 24 8 Z" />
          <path {...p} d="M18 31 A6 6 0 0 0 24 37" strokeOpacity={0.6} />
        </>
      ) : name === "letter" ? (
        <>
          <path {...p} d="M12 10 H32 L37 15 V38 H12 Z" />
          <path {...p} d="M17 19 H32 M17 25 H32 M17 31 H27" strokeOpacity={0.7} />
        </>
      ) : name === "scroll" ? (
        <>
          <path {...p} d="M14 12 H34 V36 H14 Z" />
          <path {...p} d="M10 12 A4 4 0 0 1 18 12 M30 36 A4 4 0 0 0 38 36" />
          <path {...p} d="M19 19 H30 M19 24 H30 M19 29 H26" strokeOpacity={0.7} />
        </>
      ) : name === "chain" ? (
        <>
          <rect {...p} x={8} y={17} width={18} height={12} rx={6} />
          <rect {...p} x={22} y={19} width={18} height={12} rx={6} />
        </>
      ) : name === "crown" ? (
        <>
          <path {...p} d="M10 34 L8 16 L17 24 L24 12 L31 24 L40 16 L38 34 Z" />
          <path {...p} d="M24 2 V9 M21 5 H27" strokeWidth={2} />
          <path {...p} d="M11 39 H37" strokeOpacity={0.7} />
        </>
      ) : name === "house" ? (
        <>
          <path {...p} d="M8 22 L24 10 L40 22 V39 H8 Z" />
          <path {...p} d="M24 22 V34 M19 27 H29" strokeOpacity={0.8} />
        </>
      ) : name === "coin" ? (
        <>
          <circle {...p} cx={24} cy={24} r={15} />
          <circle {...p} cx={24} cy={24} r={11} strokeOpacity={0.45} />
          <path {...p} d="M24 17 V31 M18 22 H30" strokeWidth={2.6} />
        </>
      ) : (
        <path {...p} d="M24 8 C30 16 32 22 30 28 A6 6 0 0 1 18 28 C16 22 20 16 24 8 Z" />
      )}
    </svg>
  );
};

// ---------- Evidence chips ----------
export const Chip: React.FC<{ tag: Tag }> = ({ tag }) => {
  const scripture = tag === "SCRIPTURE";
  return (
    <span
      style={{
        fontFamily: display,
        fontWeight: 600,
        fontSize: 15,
        letterSpacing: 2.5,
        padding: "3px 10px 2px",
        borderRadius: 6,
        color: scripture ? C.navy : "#f6eed8",
        background: scripture ? C.scripture : "rgba(243,234,210,0.08)",
        border: scripture ? "none" : `1.2px solid rgba(243,234,210,0.75)`,
        marginRight: 8,
      }}
    >
      {tag === "ARCHAEOLOGY" ? "HISTORY · ARCHAEOLOGY" : tag}
    </span>
  );
};

// ---------- Caption pill (bottom left) ----------
const CaptionPill: React.FC<{ c: CaptionT; frame: number }> = ({ c, frame }) => {
  const { op, rise } = inOut(frame, c.from, c.to);
  if (op <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: SIDE,
        bottom: 92,
        transform: `translateY(${rise}px)`,
        opacity: op,
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "16px 26px 16px 16px",
        borderRadius: 18,
        background: "rgba(11,16,38,0.84)",
        border: "1.5px solid rgba(255,201,60,0.5)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
        maxWidth: 820,
      }}
    >
      {c.icon ? (
        <div style={{ width: 64, height: 64, borderRadius: 32, border: "1.5px solid rgba(255,201,60,0.6)", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
          <Icon name={c.icon} />
        </div>
      ) : null}
      <div>
        <div style={{ marginBottom: 8 }}>{c.tags.map((t) => <Chip key={t} tag={t} />)}</div>
        <div style={{ fontFamily: display, fontWeight: 600, fontSize: 34, letterSpacing: 1.2, color: "#ffffff", lineHeight: 1.1 }}>{c.title}</div>
        <div style={{ fontFamily: body, fontWeight: 400, fontSize: 19, color: "rgba(255,255,255,0.78)", marginTop: 6, lineHeight: 1.3 }}>{c.source}</div>
      </div>
    </div>
  );
};

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {CAPTIONS.map((c, i) => (
        <CaptionPill key={i} c={c} frame={frame} />
      ))}
    </>
  );
};

// ---------- HUD ----------
const yearAt = (frame: number) => {
  let k = 0;
  while (k < YEARS.length - 1 && YEARS[k + 1].f <= frame) k++;
  const a = YEARS[k];
  const b = YEARS[k + 1];
  if (b && b.roll && frame > a.f) {
    // the years roll toward the next key over 1.4 s before it
    const start = b.f - 42;
    if (frame >= start) {
      const t = interpolate(frame, [start, b.f], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
      const v = a.value + (b.value - a.value) * t;
      return { value: v, label: t >= 1 ? b.label : `AD ${Math.round(v)}` };
    }
  }
  return { value: a.value, label: a.label };
};
const RULER_Y = HEIGHT - 26;
const RULER_X0 = SIDE;
const RULER_X1 = WIDTH - SIDE;
const yearX = (y: number) => RULER_X0 + (Math.max(0, Math.min(2025, y)) / 2025) * (RULER_X1 - RULER_X0);

export const Hud: React.FC = () => {
  const frame = useCurrentFrame();
  const { value, label } = yearAt(frame);
  const ch = chapterAt(frame);
  const chOp = ch ? interpolate(frame, [ch.card + CARD_FRAMES - 10, ch.card + CARD_FRAMES + 8], [0, 1], clamp) : 0;
  const est = EST.find((e) => frame >= e.from && frame < e.to);
  const estOp = est ? interpolate(frame, [est.from, est.from + 12, est.to - 12, est.to], [0, 1, 1, 0], clamp) : 0;
  const show = interpolate(frame, [12, 36], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: show, pointerEvents: "none" }}>
      {/* a light veil under the top of the HUD */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 220, background: "linear-gradient(to bottom, rgba(5,7,14,0.55), rgba(5,7,14,0))" }} />
      {ch ? (
        <div style={{ position: "absolute", left: SIDE, top: 52, opacity: chOp, fontFamily: display, fontWeight: 500, fontSize: 26, letterSpacing: 4, color: "#ffffff" }}>
          <span style={{ color: GOLD, marginRight: 12 }}>{ch.n}</span>
          {ch.title.toUpperCase()}
        </div>
      ) : null}
      <div style={{ position: "absolute", right: SIDE, top: 40, textAlign: "right" }}>
        <div style={{ fontFamily: display, fontWeight: 500, fontSize: 16, letterSpacing: 5, color: "rgba(255,255,255,0.55)" }}>YEAR</div>
        <div style={{ fontFamily: display, fontWeight: 600, fontSize: 58, lineHeight: 1.05, color: "#ffffff", textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>{label}</div>
        <div style={{ fontFamily: body, fontWeight: 400, fontSize: 19, color: "rgba(255,255,255,0.62)", opacity: estOp, height: 24, marginTop: 4 }}>{est?.text ?? ""}</div>
      </div>
      {/* the 2,000-year ruler: a hairline, chapter ticks, a small gold playhead */}
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <line x1={RULER_X0} x2={RULER_X1} y1={RULER_Y} y2={RULER_Y} stroke="#ffffff" strokeOpacity={0.28} strokeWidth={2} />
        <line x1={RULER_X0} x2={yearX(value)} y1={RULER_Y} y2={RULER_Y} stroke={GOLD} strokeOpacity={0.75} strokeWidth={2} />
        {[30, 64, 376, 635, 1482, 1730, 2025].map((y) => (
          <line key={y} x1={yearX(y)} x2={yearX(y)} y1={RULER_Y - 4} y2={RULER_Y + 4} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.5} />
        ))}
        <circle cx={yearX(value)} cy={RULER_Y} r={5} fill={GOLD} stroke="#fff6dc" strokeWidth={1.5} />
        <text x={RULER_X0} y={RULER_Y - 10} fill="#ffffff" fillOpacity={0.4} fontFamily={display} fontSize={13} letterSpacing={2}>
          AD 1
        </text>
        <text x={RULER_X1} y={RULER_Y - 10} textAnchor="end" fill="#ffffff" fillOpacity={0.4} fontFamily={display} fontSize={13} letterSpacing={2}>
          TODAY
        </text>
      </svg>
    </div>
  );
};

// ---------- Chapter cards ----------
export const ChapterCards: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {CHAPTERS.map((c) => {
        const from = c.card;
        const to = c.card + CARD_FRAMES;
        if (frame < from || frame > to) return null;
        const { op, rise } = inOut(frame, from, to);
        const dim = interpolate(frame, [from, from + 10, to - 10, to], [0, 0.6, 0.6, 0], clamp);
        return (
          <div key={c.n} style={{ position: "absolute", inset: 0 }}>
            <div style={{ position: "absolute", inset: 0, background: `rgba(5,7,14,${dim})` }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 380, textAlign: "center", opacity: op, transform: `translateY(${rise}px)` }}>
              <div style={{ fontFamily: display, fontWeight: 500, fontSize: 40, letterSpacing: 14, color: GOLD }}>{c.n}</div>
              <div style={{ fontFamily: display, fontWeight: 600, fontSize: 108, letterSpacing: 4, color: "#ffffff", lineHeight: 1.1, textShadow: "0 4px 24px rgba(0,0,0,0.7)" }}>
                {c.title.toUpperCase()}
              </div>
              <div style={{ width: 140, height: 2, background: GOLD, opacity: 0.8, margin: "22px auto 18px" }} />
              <div style={{ fontFamily: body, fontWeight: 400, fontSize: 30, color: "rgba(255,255,255,0.78)", letterSpacing: 1 }}>{c.years}</div>
            </div>
          </div>
        );
      })}
    </>
  );
};

// ---------- Scripture cards (Acts 1:8) ----------
export const ScriptureCards: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {SCRIPTURE_CARDS.map((s, i) => {
        if (frame < s.from || frame > s.to) return null;
        const { op, rise } = inOut(frame, s.from, s.to);
        const dim = interpolate(frame, [s.from, s.from + 14, s.to - 9, s.to], [0, 0.42, 0.42, 0], clamp);
        return (
          <div key={i} style={{ position: "absolute", inset: 0 }}>
            <div style={{ position: "absolute", inset: 0, background: `rgba(5,7,14,${dim})` }} />
            <div style={{ position: "absolute", left: 260, right: 260, top: 330, textAlign: "center", opacity: op, transform: `translateY(${rise}px)` }}>
              <div style={{ marginBottom: 26 }}>
                <Chip tag="SCRIPTURE" />
                <span style={{ fontFamily: display, fontWeight: 600, fontSize: 22, letterSpacing: 4, color: GOLD }}>{s.ref}</span>
              </div>
              <div style={{ fontFamily: body, fontWeight: 500, fontSize: 54, lineHeight: 1.3, color: "#ffffff", textShadow: "0 3px 18px rgba(0,0,0,0.8)" }}>{s.text}</div>
            </div>
          </div>
        );
      })}
    </>
  );
};

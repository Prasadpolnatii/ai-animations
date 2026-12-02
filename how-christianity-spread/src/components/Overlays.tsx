import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C } from "../data";
import { body, display, ui } from "../fonts";
import { CAPTIONS, Caption as CaptionT, EST, HUD_IN, IconName, SCRIPTURE_CARDS, Tag, YEARS } from "../scenes";
import { CARD_FRAMES, CHAPTERS, GOLD, HEIGHT, TOTAL_FRAMES, WIDTH, chapterAt } from "../timeline";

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
        fontFamily: ui,
        fontWeight: 800,
        fontSize: 14,
        letterSpacing: 2,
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
        bottom: 132,
        transform: `translateY(${rise}px)`,
        opacity: op,
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "14px 26px 14px 14px",
        borderRadius: 20,
        background: "linear-gradient(135deg, rgba(14,18,40,0.82), rgba(8,10,22,0.7))",
        border: "1px solid rgba(255,255,255,0.16)",
        backdropFilter: "blur(12px)",
        boxShadow: "0 12px 34px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)",
        maxWidth: 860,
      }}
    >
      {c.icon ? (
        <div style={{ width: 62, height: 62, borderRadius: 31, background: "radial-gradient(circle at 35% 30%, #ffe28a, #ffc93c 55%, #a87a10)", boxShadow: "0 0 18px rgba(255,201,60,0.45)", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
          <Icon name={c.icon} color="#1a1406" size={40} />
        </div>
      ) : null}
      <div>
        <div style={{ marginBottom: 6 }}>{c.tags.map((t) => <Chip key={t} tag={t} />)}</div>
        <div style={{ fontFamily: display, fontWeight: 700, fontSize: 30, letterSpacing: 1.5, color: "#ffffff", lineHeight: 1.15 }}>{c.title}</div>
        <div style={{ fontFamily: body, fontWeight: 500, fontSize: 18, color: "rgba(255,255,255,0.75)", marginTop: 5, lineHeight: 1.3 }}>{c.source}</div>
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
// ---------- The timeline bar (bottom centre) ----------
// A floating glass bar in six chapter segments, each in its chapter's colour with its years under it.
// The fill advances with the film (by chapter, not by calendar: Chapter I's 80 years get as much room
// as Chapter VI's 300), the current segment glows, and a bubble riding the playhead shows the year.
export const CHAPTER_COLORS = ["#ffc93c", "#ff3b30", "#1fe39a", "#a66bff", "#22d3ff", "#ff8a00"];
const BAR_W = 1060;
const BAR_X = (WIDTH - BAR_W) / 2;
const BAR_Y = HEIGHT - 58;
const SEG_GAP = 8;
const SEG_W = (BAR_W - SEG_GAP * 5) / 6;
const progressAt = (frame: number) => {
  for (let k = CHAPTERS.length - 1; k >= 0; k--) {
    const from = CHAPTERS[k].card + CARD_FRAMES;
    if (frame >= CHAPTERS[k].card) {
      const to = k + 1 < CHAPTERS.length ? CHAPTERS[k + 1].card : TOTAL_FRAMES;
      return { k, t: interpolate(frame, [from, to], [0, 1], clamp) };
    }
  }
  return { k: -1, t: 0 };
};

const TimelineBar: React.FC<{ frame: number; label: string; est?: string; estOp: number }> = ({ frame, label, est, estOp }) => {
  const { k, t } = progressAt(frame);
  const headX = k < 0 ? BAR_X : BAR_X + k * (SEG_W + SEG_GAP) + t * SEG_W;
  const col = k < 0 ? GOLD : CHAPTER_COLORS[k];
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* the glass bar */}
      <div
        style={{
          position: "absolute",
          left: BAR_X - 14,
          top: BAR_Y - 14,
          width: BAR_W + 28,
          height: 30,
          borderRadius: 15,
          background: "rgba(8,10,22,0.55)",
          border: "1px solid rgba(255,255,255,0.14)",
          backdropFilter: "blur(10px)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
        }}
      />
      {CHAPTERS.map((c, i) => {
        const x = BAR_X + i * (SEG_W + SEG_GAP);
        const fill = i < k ? 1 : i === k ? t : 0;
        const on = i === k;
        const cc = CHAPTER_COLORS[i];
        return (
          <div key={c.n}>
            <div style={{ position: "absolute", left: x, top: BAR_Y - 3, width: SEG_W, height: 6, borderRadius: 3, background: cc, opacity: on ? 0.32 : 0.18 }} />
            <div style={{ position: "absolute", left: x, top: BAR_Y - 3, width: SEG_W * fill, height: 6, borderRadius: 3, background: `linear-gradient(90deg, ${cc}cc, ${cc})`, boxShadow: on ? `0 0 14px ${cc}, 0 0 4px ${cc}` : "none", opacity: i < k ? 0.75 : 1 }} />
            <div
              style={{
                position: "absolute",
                left: x,
                width: SEG_W,
                top: BAR_Y + 18,
                textAlign: "center",
                fontFamily: ui,
                fontWeight: 800,
                fontSize: 14,
                letterSpacing: 1.5,
                color: on ? "#ffffff" : "rgba(255,255,255,0.6)",
                textShadow: "0 1px 4px rgba(0,0,0,0.9)",
              }}
            >
              <span style={{ color: on ? cc : "rgba(255,255,255,0.55)" }}>{c.n}</span>&nbsp;&nbsp;{c.years.toUpperCase()}
            </div>
          </div>
        );
      })}
      {/* the playhead and its year bubble */}
      <div style={{ position: "absolute", left: headX - 8, top: BAR_Y - 8, width: 16, height: 16, borderRadius: 8, background: "#ffffff", boxShadow: `0 0 0 4px ${col}88, 0 0 18px ${col}` }} />
      <div style={{ position: "absolute", left: headX, top: BAR_Y - 62, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div
          style={{
            padding: "5px 16px 4px",
            borderRadius: 14,
            background: "rgba(8,10,22,0.82)",
            border: `1.5px solid ${col}`,
            boxShadow: `0 0 18px ${col}55, 0 6px 16px rgba(0,0,0,0.5)`,
            fontFamily: display,
            fontWeight: 800,
            fontSize: 24,
            letterSpacing: 1.5,
            color: "#ffffff",
            whiteSpace: "nowrap",
          }}
        >
          {label}
          {est ? <span style={{ fontFamily: ui, fontWeight: 700, fontSize: 15, letterSpacing: 0.5, color: "rgba(255,255,255,0.75)", marginLeft: 12, opacity: estOp }}>{est}</span> : null}
        </div>
        <div style={{ width: 0, height: 0, borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderTop: `8px solid ${col}` }} />
      </div>
    </div>
  );
};

export const Hud: React.FC = () => {
  const frame = useCurrentFrame();
  const { label } = yearAt(frame);
  const ch = chapterAt(frame);
  const chOp = ch ? interpolate(frame, [ch.card + CARD_FRAMES - 10, ch.card + CARD_FRAMES + 8], [0, 1], clamp) : 0;
  const est = EST.find((e) => frame >= e.from && frame < e.to);
  const estOp = est ? interpolate(frame, [est.from, est.from + 12, est.to - 12, est.to], [0, 1, 1, 0], clamp) : 0;
  const show = interpolate(frame, [HUD_IN, HUD_IN + 24], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: show, pointerEvents: "none" }}>
      {/* a light veil under the top of the HUD, and one under the timeline */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 200, background: "linear-gradient(to bottom, rgba(5,7,14,0.5), rgba(5,7,14,0))" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 170, background: "linear-gradient(to top, rgba(5,7,14,0.55), rgba(5,7,14,0))" }} />
      {ch ? (
        <div style={{ position: "absolute", left: SIDE, top: 50, opacity: chOp, fontFamily: display, fontWeight: 700, fontSize: 24, letterSpacing: 4, color: "#ffffff", textShadow: "0 2px 8px rgba(0,0,0,0.7)" }}>
          <span style={{ color: CHAPTER_COLORS[CHAPTERS.indexOf(ch)], marginRight: 12 }}>{ch.n}</span>
          {ch.title.toUpperCase()}
        </div>
      ) : null}
      <TimelineBar frame={frame} label={label} est={est?.text} estOp={estOp} />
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
        // the card lands on a hit (SFX in scenes.ts): a giant numeral settles behind, the title's
        // letters drop in one by one, a light sweeps across it, the gold rule draws out
        const local = frame - from;
        const out = interpolate(frame, [to - 10, to], [1, 0], clamp);
        const dim = interpolate(frame, [from, from + 6, to - 10, to], [0, 0.68, 0.68, 0], clamp);
        const num = interpolate(local, [0, 16], [0, 1], { ...clamp, easing: cardIn });
        const title = c.title.toUpperCase();
        // a long title breaks into two balanced lines (at the space nearest the middle; on a tie, the
        // later one: "CRESCENT, CROWN" / "AND CROSS"), never letting a single letter wrap on its own
        const lines = (() => {
          if (title.length <= 20) return [title];
          let best = -1;
          let score = Infinity;
          for (let i = 0; i < title.length; i++) {
            if (title[i] !== " ") continue;
            const d = Math.abs(i - (title.length - i - 1));
            if (d <= score) {
              score = d;
              best = i;
            }
          }
          return best < 0 ? [title] : [title.slice(0, best).replace(/,$/, ","), title.slice(best + 1)];
        })();
        const sweep = interpolate(local, [14, 44], [-30, 130], clamp);
        const rule = interpolate(local, [10, 30], [0, 1], { ...clamp, easing: cardIn });
        const sub = interpolate(local, [20, 32], [0, 1], clamp);
        return (
          <div key={c.n} style={{ position: "absolute", inset: 0, opacity: out }}>
            <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 50%, rgba(5,7,14,${dim * 0.75}) 0%, rgba(5,7,14,${dim}) 70%)` }} />
            {/* a horizontal flare of light opens behind the title */}
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 520,
                width: 1500 * num,
                height: 260,
                transform: "translate(-50%, -50%)",
                background: "radial-gradient(ellipse at 50% 50%, rgba(255,214,120,0.32) 0%, rgba(255,201,60,0.12) 35%, rgba(255,201,60,0) 70%)",
                opacity: num,
              }}
            />
            <div style={{ position: "absolute", left: "50%", top: 520, width: 1100 * rule, height: 2, transform: "translate(-50%, -50%)", background: "linear-gradient(90deg, rgba(255,230,160,0), rgba(255,240,200,0.9), rgba(255,230,160,0))", opacity: 0.55 * (1 - sub * 0.6) }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: lines.length > 1 ? 350 : 410, textAlign: "center" }}>
              <div style={{ fontFamily: ui, fontWeight: 800, fontSize: 24, letterSpacing: 14, color: GOLD, opacity: num }}>CHAPTER {c.n}</div>
              <div style={{ fontFamily: display, fontWeight: 800, fontSize: 104, letterSpacing: 6, lineHeight: 1.15, color: "#ffffff" }}>
                {lines.map((line, li) => (
                  <div key={li} style={{ whiteSpace: "nowrap" }}>
                    {line.split("").map((ch, j) => {
                  const k = lines.slice(0, li).reduce((n, l) => n + l.length + 1, 0) + j;
                  const t = interpolate(local, [4 + k * 1.2, 12 + k * 1.2], [0, 1], { ...clamp, easing: cardIn });
                  // the light sweeps across the letters left to right
                  const pos = ((k + 0.5) / title.length) * 100;
                  const shine = Math.max(0, 1 - Math.abs(sweep - pos) / 14);
                  return (
                    <span
                      key={k}
                      style={{
                        display: "inline-block",
                        opacity: t,
                        transform: `translateY(${(1 - t) * -46}px)`,
                        filter: `blur(${(1 - t) * 8}px)`,
                        whiteSpace: "pre",
                        color: shine > 0 ? `rgb(255, ${255 - 12 * shine}, ${255 - 70 * shine})` : "#ffffff",
                        textShadow: `0 4px 22px rgba(0,0,0,0.75), 0 0 ${30 * shine}px rgba(255,220,140,${0.9 * shine})`,
                      }}
                    >
                      {ch}
                    </span>
                  );
                    })}
                  </div>
                ))}
              </div>
              <div style={{ width: 220 * rule, height: 3, background: GOLD, margin: "20px auto 18px", boxShadow: "0 0 18px rgba(255,201,60,0.8)" }} />
              <div style={{ fontFamily: body, fontWeight: 500, fontSize: 32, color: "rgba(255,255,255,0.85)", letterSpacing: 2, opacity: sub, transform: `translateY(${(1 - sub) * 12}px)` }}>{c.years}</div>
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
                <span style={{ fontFamily: ui, fontWeight: 800, fontSize: 20, letterSpacing: 4, color: GOLD }}>{s.ref}</span>
              </div>
              <div style={{ fontFamily: body, fontWeight: 500, fontSize: 54, lineHeight: 1.3, color: "#ffffff", textShadow: "0 3px 18px rgba(0,0,0,0.8)" }}>{s.text}</div>
            </div>
          </div>
        );
      })}
    </>
  );
};

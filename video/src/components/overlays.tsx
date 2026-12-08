/**
 * Global overlays. They sit above every chapter <Sequence>, read timeline.json directly and use the
 * ABSOLUTE frame, so nothing is clipped at a chapter boundary (e.g. an Evidence Meter verdict spoken
 * 0.5–0.9 s before the next chapter starts stays up for its full hold).
 */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CHAPTER_META, chapterKicker } from "../data/chapterMeta";
import { timeline } from "../data";
import type { MeterCue, QuoteCue, Rating } from "../data/types";
import { at, sec2f, stripOuterQuotes, tokenize, wordsBetween } from "../lib/cues";
import { C, F, RATING } from "../theme";
import { clamp, easeOut, Kicker, Tag } from "./primitives";
import { SOURCE_VOICE, VOICE, VoiceBadge } from "./VoiceBadge";

const S = (s: number) => sec2f(s);
const CARD_S = 4.2; // chapter title card length (s); +0.8 s when it carries an act line

/* ------------------------------------------------------------------ Evidence Meter */

const METER_HOLD_S = 2.5;
const SEGMENTS: Rating[] = ["green", "yellow", "orange"];

type MeterGroup = { section: string; kind: "legend" | "verdict"; items: MeterCue[]; inF: number; outF: number };

const meterGroups: MeterGroup[] = (() => {
  const out: MeterGroup[] = [];
  for (const m of timeline.evidence_meter) {
    const last = out[out.length - 1];
    if (last && last.section === m.section) last.items.push(m);
    else out.push({ section: m.section, kind: m.kind ?? "verdict", items: [m], inF: 0, outF: 0 });
  }
  for (const g of out) {
    // entrance on "Evidence Meter…" (spoken_at) when present, else just before the colour word
    g.inF = Math.min(...g.items.map((m) => S(m.spoken_at ? m.spoken_at.t : m.t - 0.6)));
    if (g.kind === "legend") {
      g.outF = S(at("intro", "i'll tell you", { edge: "end" }) + 1.2);
    } else {
      g.outF = Math.max(...g.items.map((m) => S(m.t + METER_HOLD_S)));
    }
  }
  return out;
})();

const Gauge: React.FC<{ rating: Rating; settleF: number; frame: number; width: number }> = ({ rating, settleF, frame, width }) => {
  const segW = (width - 16) / 3;
  const target = SEGMENTS.indexOf(rating);
  // before the verdict the marker "weighs" across the scale, then settles on the rating
  const weigh = 0.5 + 0.5 * Math.sin((frame - settleF) / 7);
  const settle = interpolate(frame, [settleF - 2, settleF + 12], [0, 1], { ...clamp, easing: easeOut });
  const pos = (1 - settle) * (weigh * 2) + settle * target;
  const x = pos * (segW + 8) + segW / 2;
  return (
    <div style={{ position: "relative", width, height: 46 }}>
      <div style={{ display: "flex", gap: 8, position: "absolute", top: 18 }}>
        {SEGMENTS.map((r, i) => (
          <div
            key={r}
            style={{
              width: segW,
              height: 14,
              borderRadius: 2,
              background: RATING[r].color,
              opacity: i === target ? 0.35 + 0.65 * settle : 0.22,
              boxShadow: i === target && settle > 0.5 ? `0 0 22px ${RATING[r].color}` : "none",
            }}
          />
        ))}
      </div>
      <svg width="22" height="16" style={{ position: "absolute", left: x - 11, top: 0 }}>
        <path d="M1 1 L21 1 L11 15 Z" fill={C.ink} />
      </svg>
    </div>
  );
};

const MeterVerdict: React.FC<{ g: MeterGroup; frame: number }> = ({ g, frame }) => {
  const a = interpolate(frame, [g.inF, g.inF + 12], [0, 1], { ...clamp, easing: easeOut });
  const b = interpolate(frame, [g.outF - 14, g.outF], [1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        right: 120,
        top: 300,
        width: 660,
        padding: "30px 36px 34px",
        background: C.panel,
        border: `1px solid ${C.hair}`,
        borderTop: `3px solid ${C.brass}`,
        opacity: Math.min(a, b),
        translate: `${(1 - a) * 40}px 0px`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
      }}
    >
      <Kicker size={22}>Evidence Meter</Kicker>
      {g.items.map((m, k) => {
        const settleF = S(m.t);
        const rowIn = interpolate(frame, [S(m.spoken_at?.t ?? m.t - 0.6), S(m.spoken_at?.t ?? m.t - 0.6) + 10], [0, 1], clamp);
        const wordIn = interpolate(frame, [settleF, settleF + 10], [0, 1], { ...clamp, easing: easeOut });
        return (
          <div key={k} style={{ marginTop: k === 0 ? 18 : 30, opacity: rowIn }}>
            {m.label ? (
              <div style={{ fontFamily: F.sans, fontSize: 24, color: C.inkDim, marginBottom: 6 }}>{m.label}</div>
            ) : null}
            <Gauge rating={m.rating} settleF={settleF} frame={frame} width={588} />
            {/* crisp status label under the bar: the verdict reads at a glance */}
            <div
              style={{
                fontFamily: F.sans,
                fontWeight: 600,
                fontSize: m.label ? 30 : 36,
                letterSpacing: m.label ? 3.6 : 4.4,
                textTransform: "uppercase",
                color: RATING[m.rating].color,
                marginTop: 14,
                opacity: wordIn,
                translate: `0px ${(1 - wordIn) * 10}px`,
                textShadow: `0 0 18px ${RATING[m.rating].color}55`,
              }}
            >
              {RATING[m.rating].status}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Intro explainer: Green + Yellow legend, each row lands on the spoken colour word. */
const MeterLegend: React.FC<{ g: MeterGroup; frame: number }> = ({ g, frame }) => {
  const a = interpolate(frame, [g.inF, g.inF + 14], [0, 1], { ...clamp, easing: easeOut });
  const b = interpolate(frame, [g.outF - 14, g.outF], [1, 0], clamp);
  const rows = g.items[0].legend ?? [];
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: Math.min(a, b) }}>
      <div
        style={{
          width: 1000,
          padding: "46px 60px 52px",
          background: C.panel,
          border: `1px solid ${C.hair}`,
          borderTop: `3px solid ${C.brass}`,
          boxShadow: "0 40px 100px rgba(0,0,0,0.7)",
          scale: String(0.97 + 0.03 * a),
        }}
      >
        <Kicker size={24}>Evidence Meter</Kicker>
        <div style={{ fontFamily: F.serif, fontSize: 40, color: C.inkDim, marginTop: 8 }}>How every object in this film is rated</div>
        {rows.map((r) => {
          const inR = interpolate(frame, [r.frame, r.frame + 12], [0, 1], { ...clamp, easing: easeOut });
          return (
            <div key={r.rating} style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 34, opacity: inR, translate: `${(1 - inR) * 24}px 0px` }}>
              <div style={{ width: 120, height: 18, borderRadius: 2, background: RATING[r.rating].color, boxShadow: `0 0 26px ${RATING[r.rating].color}` }} />
              <div>
                <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 56, color: RATING[r.rating].color, lineHeight: 1 }}>
                  {r.rating === "green" ? "Green" : "Yellow"}
                </div>
                <div style={{ fontFamily: F.sans, fontSize: 30, color: C.ink, marginTop: 6 }}>{r.text}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const EvidenceMeterOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const g = meterGroups.find((x) => frame >= x.inF && frame <= x.outF);
  if (!g) return null;
  return g.kind === "legend" ? <MeterLegend g={g} frame={frame} /> : <MeterVerdict g={g} frame={frame} />;
};

/* ------------------------------------------------------------------ Scripture callouts */

// A scripture card never sits on top of a chapter title card: it waits for the card to clear.
const scriptureCues = timeline.scripture.map((s) => {
  const ch = timeline.chapters.find((c) => c.id === s.section)!;
  const cardEnd = ch.frame + S(CARD_S + (CHAPTER_META[ch.id].act ? 0.8 : 0));
  return { ...s, inF: Math.max(s.start.frame, ch.id === "intro" ? 0 : cardEnd) };
});

export const ScriptureOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const s = scriptureCues.find((x) => frame >= x.inF - 4 && frame <= x.end.frame + 12);
  if (!s) return null;
  const a = interpolate(frame, [s.inF - 4, s.inF + 10], [0, 1], { ...clamp, easing: easeOut });
  const b = interpolate(frame, [s.end.frame, s.end.frame + 12], [1, 0], clamp);
  const long = (s.text?.length ?? 0) > 150;
  return (
    <div
      style={{
        position: "absolute",
        right: 120,
        top: 540,
        translate: `${(1 - a) * 30}px -50%`,
        width: 680,
        padding: "30px 38px 34px 40px",
        background: C.panel,
        borderLeft: `3px solid ${C.brass}`,
        opacity: Math.min(a, b),
        boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
      }}
    >
      <Kicker size={22}>{s.text ? `${s.text_ref ?? s.ref} · KJV` : "Scripture · KJV"}</Kicker>
      {s.text ? (
        <div
          style={{
            fontFamily: F.serifItalic,
            fontStyle: "italic",
            fontWeight: 500,
            fontSize: long ? 34 : 40,
            lineHeight: 1.34,
            color: C.ink,
            marginTop: 18,
            textIndent: "-0.4em",
            textWrap: "pretty",
          }}
        >
          “{stripOuterQuotes(s.text)}”
        </div>
      ) : (
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 54, color: C.ink, marginTop: 10 }}>{s.ref}</div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ Primary-source quote cards */

type TimedWord = { text: string; t: number };

const timedWords = (q: QuoteCue): TimedWord[] => {
  const display = stripOuterQuotes(q.text).split(/\s+/).filter(Boolean);
  const spoken = wordsBetween(q.start.t, q.end.t).filter((w) => w.s === q.section);
  let k = 0;
  return display.map((d) => {
    const n = tokenize(d).length;
    const t = spoken[Math.min(k, spoken.length - 1)]?.t0 ?? q.start.t;
    k += n;
    return { text: d, t };
  });
};

const quoteData = timeline.quotes.map((q) => ({ q, words: timedWords(q), inF: q.start.frame - 15, outF: q.end.frame + 18 }));

const StoneNoise: React.FC = () => (
  <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.3, mixBlendMode: "overlay" }}>
    <filter id="stone">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#stone)" />
  </svg>
);

const QuoteCard: React.FC<{ d: (typeof quoteData)[number]; frame: number }> = ({ d, frame }) => {
  const { q, words: ws } = d;
  const meta = SOURCE_VOICE[q.source] ?? { voice: "enemy" as const, origin: "", date: "" };
  const modern = meta.voice === "modern";
  const a = interpolate(frame, [d.inF, d.inF + 14], [0, 1], { ...clamp, easing: easeOut });
  const b = interpolate(frame, [d.outF - 14, d.outF], [1, 0], clamp);
  const o = Math.min(a, b);
  const size = Math.max(40, Math.min(60, 70 - ws.length * 0.55));
  const accent = VOICE[meta.voice].color;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <AbsoluteFill style={{ background: "rgba(5,4,3,0.74)", opacity: o }} />
      <div
        style={{
          position: "relative",
          width: 1440,
          padding: "56px 96px 60px",
          opacity: o,
          scale: String(0.985 + 0.015 * a),
          background: modern
            ? C.paper
            : "linear-gradient(160deg, #2a2723 0%, #1d1b18 55%, #171512 100%)",
          border: modern ? "1px solid #cfc6b0" : `1px solid rgba(237,230,216,0.12)`,
          boxShadow: "0 50px 120px rgba(0,0,0,0.75)",
          overflow: "hidden",
        }}
      >
        {q.stone_room_fx ? <StoneNoise /> : null}
        <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <VoiceBadge voice={meta.voice} origin={meta.origin} label={meta.label} size={21} />
          {modern ? <Tag color="#7a3b28">Recreation</Tag> : <Kicker size={18} color={C.muted}>Primary source</Kicker>}
        </div>
        <div
          style={{
            position: "relative",
            marginTop: 40,
            fontFamily: modern ? F.serif : F.serif,
            fontWeight: modern ? 600 : 500,
            fontSize: size,
            lineHeight: 1.3,
            color: modern ? C.newsInk : C.ink,
            textAlign: "left",
            textWrap: "pretty",
            textIndent: "-0.42em",
          }}
        >
          <span style={{ color: accent, opacity: 0.9 }}>“</span>
          {ws.map((w, i) => {
            const lit = interpolate(frame, [sec2f(w.t) - 2, sec2f(w.t) + 6], [0.26, 1], clamp);
            return (
              <span key={i} style={{ opacity: lit }}>
                {w.text}
                {i < ws.length - 1 ? " " : ""}
              </span>
            );
          })}
          <span style={{ color: accent, opacity: 0.9 }}>”</span>
        </div>
        <div style={{ position: "relative", marginTop: 36, display: "flex", alignItems: "center", gap: 16, justifyContent: "flex-start" }}>
          <div style={{ width: 46, height: 2, background: modern ? C.newsInk : accent }} />
          <div style={{ fontFamily: F.sans, fontWeight: 400, fontSize: 24, letterSpacing: "0.03em", color: modern ? "#4a443a" : C.inkDim }}>
            {modern ? "Classified advertisement · The Wall Street Journal · " + meta.date : `${q.source} · ${meta.origin} · ${meta.date}`}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const QuoteOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const d = quoteData.find((x) => frame >= x.inF && frame <= x.outF);
  return d ? <QuoteCard d={d} frame={frame} /> : null;
};

/* ------------------------------------------------------------------ Chapter title cards + running tag */


export const ChapterOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const ch = [...timeline.chapters].reverse().find((c) => frame >= c.frame);
  if (!ch || ch.id === "cold_open") return null;
  const m = CHAPTER_META[ch.id];
  const local = frame - ch.frame;
  const cardEnd = S(CARD_S + (m.act ? 0.8 : 0));
  const inA = interpolate(local, [0, 16], [0, 1], { ...clamp, easing: easeOut });
  const outA = interpolate(local, [cardEnd - 14, cardEnd], [1, 0], clamp);
  const card = Math.min(inA, outA);
  const tagA = interpolate(local, [cardEnd, cardEnd + 20], [0, 1], clamp) * interpolate(frame, [ch.end.frame - 20, ch.end.frame], [1, 0], clamp);
  const quoteUp = quoteData.some((x) => frame >= x.inF && frame <= x.outF);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* the intro opens under the main title, so it only gets the running tag */}
      {local < cardEnd + 2 && ch.id !== "intro" ? (
        <AbsoluteFill style={{ opacity: card }}>
          <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(8,7,6,0.94) 0%, rgba(8,7,6,0.78) 42%, rgba(8,7,6,0) 78%)" }} />
          {m.num ? (
            <div
              style={{
                position: "absolute",
                left: 96,
                top: 540,
                translate: `0px -54%`,
                fontFamily: F.serif,
                fontWeight: 700,
                fontSize: 560,
                lineHeight: 1,
                color: C.brass,
                opacity: 0.07 * inA,
                letterSpacing: "-0.04em",
              }}
            >
              {String(m.num).padStart(2, "0")}
            </div>
          ) : null}
          <div style={{ position: "absolute", left: 120, top: 540, translate: `0px -50%`, width: 1100 }}>
            {m.act ? <Kicker size={24} color={C.inkDim} style={{ marginBottom: 26 }}>{m.act}</Kicker> : null}
            <Kicker size={26}>{chapterKicker(m, ch.id)}</Kicker>
            <div
              style={{
                fontFamily: F.serif,
                fontWeight: 600,
                fontSize: 120,
                lineHeight: 1.02,
                letterSpacing: "-0.01em",
                color: C.ink,
                marginTop: 12,
                textWrap: "balance",
                translate: `${(1 - inA) * -24}px 0px`,
              }}
            >
              {m.title}
            </div>
            <div style={{ height: 2, background: C.brass, width: 140 * inA, marginTop: 30 }} />
            {m.sub ? <div style={{ fontFamily: F.sans, fontWeight: 400, fontSize: 28, letterSpacing: "0.02em", color: C.inkDim, marginTop: 24 }}>{m.sub}</div> : null}
          </div>
        </AbsoluteFill>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: 120,
          top: 56,
          opacity: tagA * (quoteUp ? 0 : 0.85),
          fontFamily: F.sans,
          fontWeight: 600,
          fontSize: 17,
          letterSpacing: "0.24em",
          textTransform: "uppercase",
          color: C.inkDim,
          textShadow: "0 1px 4px rgba(0,0,0,0.9)",
        }}
      >
        {m.num ? <span style={{ color: C.brass }}>{String(m.num).padStart(2, "0")} · </span> : null}
        {m.title}
      </div>
    </AbsoluteFill>
  );
};

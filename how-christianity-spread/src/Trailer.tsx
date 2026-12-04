import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { heavy } from "./fonts";
import plan from "./trailer.json";

// The 60-second 9:16 trailer (YouTube Shorts / Reels) for the 11-minute film. The picture is
// public/trailer/base.mp4 (scripts/trailer.py: the film sped up, cropped into a 9:16 frame); on top:
// the hook as a title, the narration as word-by-word captions, a year ticker, and the end card
// (watch the full story on YouTube, subscribe). Shorts UI: the right column of buttons and the
// bottom title area stay clear of text.
//   python3 scripts/trailer.py
//   npx remotion render Trailer out/trailer-raw.mp4 && TP=-2.2 bash scripts/master.sh ...

loadFont({ family: "Oswald", url: staticFile("fonts/Oswald-latin.woff2"), weight: "200 700", format: "woff2" });

type Cap = { w: string; t: number };
type Seg = { k: number; kind: "vo" | "burst" | "end"; start: number; frames: number; vo?: string; vo_at?: number; vo_len?: number; caps?: Cap[]; year?: string | string[] };
const SEGS = plan.segments as unknown as Seg[];
export const TRAILER_FRAMES = plan.total;
const FPS = 30;
const GOLD = "#FFCC1F";
const RED = "#FF0033";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeIn = Easing.bezier(0.16, 1, 0.3, 1);
const db = (d: number) => 10 ** (d / 20);
const END = SEGS.find((s) => s.kind === "end")!;

// ---------- type ----------
const Heavy: React.FC<{ size: number; color?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ size, color = "#fff", children, style }) => (
  <div
    style={{
      fontFamily: heavy,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1.02,
      letterSpacing: -0.5,
      textTransform: "uppercase",
      color,
      WebkitTextStroke: `${Math.max(3, Math.round(size / 22))}px #000`,
      paintOrder: "stroke fill",
      textShadow: "0 6px 24px rgba(0,0,0,0.9)",
      ...style,
    }}
  >
    {children}
  </div>
);

// ---------- the hook, held at the top until the end card ----------
const Title: React.FC<{ f: number }> = ({ f }) => {
  const k = interpolate(f, [0, 14], [0, 1], { ...clamp, easing: easeIn });
  const out = interpolate(f, [END.start - 2, END.start + 8], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 205, textAlign: "center", opacity: k * out, transform: `translateY(${(1 - k) * 40}px)` }}>
      <Heavy size={82} style={{ whiteSpace: "nowrap", letterSpacing: -1 }}>How did 120 people</Heavy>
      <Heavy size={82} color={GOLD} style={{ whiteSpace: "nowrap", letterSpacing: -1, marginTop: 8 }}>
        become 2.3 billion?
      </Heavy>
    </div>
  );
};

// ---------- captions: up to four words at a time, the spoken word in gold ----------
const chunks = (caps: Cap[]) => {
  const out: Cap[][] = [];
  let cur: Cap[] = [];
  for (const c of caps) {
    cur.push(c);
    if (cur.length >= 3 || /[.,?!:]$/.test(c.w)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  // a lone short word joins the chunk before it
  return out.reduce<Cap[][]>((a, c) => {
    if (c.length === 1 && a.length && a[a.length - 1].length < 3 && c[0].w.length < 8) a[a.length - 1].push(...c);
    else a.push(c);
    return a;
  }, []);
};

const Captions: React.FC<{ seg: Seg; f: number }> = ({ seg, f }) => {
  if (!seg.caps) return null;
  const t = (f - seg.start) / FPS;
  const cs = chunks(seg.caps);
  const end = (seg.vo_at ?? 0) + (seg.vo_len ?? 0) + 0.25;
  const i = cs.findIndex((c, j) => t >= c[0].t - 0.05 && (j === cs.length - 1 ? t < end : t < cs[j + 1][0].t - 0.05));
  if (i < 0) return null;
  const c = cs[i];
  const local = t - (c[0].t - 0.05);
  const pop = interpolate(local, [0, 0.18], [0.85, 1], { ...clamp, easing: easeIn });
  return (
    <div style={{ position: "absolute", left: 60, right: 140, top: 1350, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 22, rowGap: 0, transform: `scale(${pop})` }}>
        {c.map((w, j) => {
          const on = t >= w.t - 0.03;
          const now = on && (j === c.length - 1 || t < c[j + 1].t - 0.03);
          return (
            <Heavy key={j} size={68} color={now ? GOLD : "#fff"} style={{ opacity: on ? 1 : 0.35 }}>
              {w.w}
            </Heavy>
          );
        })}
      </div>
    </div>
  );
};

// ---------- the year: holds on a line, rolls through a fast-forward ----------
const yearNum = (y: string) => (y === "TODAY" ? 2025 : parseInt(y.replace(/[^0-9]/g, ""), 10));
const Year: React.FC<{ seg: Seg; f: number }> = ({ seg, f }) => {
  if (!seg.year) return null;
  let label: string;
  if (Array.isArray(seg.year)) {
    const [a, b] = seg.year.map(yearNum);
    const v = Math.round(interpolate(f - seg.start, [2, seg.frames - 4], [a, b], { ...clamp, easing: Easing.bezier(0.45, 0, 0.25, 1) }));
    label = v < 500 ? `AD ${v}` : String(v);
  } else label = seg.year;
  return (
    <div style={{ position: "absolute", right: 30, top: 584, padding: "6px 22px 8px", background: "rgba(11,16,38,0.88)", border: "2px solid rgba(255,201,60,0.8)", borderRadius: 14, fontFamily: "Oswald", fontWeight: 600, fontSize: 52, letterSpacing: 2, color: "#ffc93c", lineHeight: 1 }}>
      {label}
    </div>
  );
};

// ---------- the end card ----------
const Bell: React.FC<{ swing: number }> = ({ swing }) => (
  <svg width={54} height={54} viewBox="-27 -27 54 54" style={{ transform: `rotate(${swing}deg)`, transformOrigin: "50% 15%" }}>
    <path d="M0 -20 C -11 -20 -15 -11 -15 -2 L -15 8 L -20 14 L 20 14 L 15 8 L 15 -2 C 15 -11 11 -20 0 -20 Z" fill="#fff" />
    <circle cx={0} cy={18} r={5} fill="#fff" />
  </svg>
);

const Pointer: React.FC<{ press: number }> = ({ press }) => (
  <svg width={90} height={110} viewBox="0 0 90 110" style={{ transform: `scale(${1 - press * 0.12})`, transformOrigin: "30% 10%", filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.7))" }}>
    <path d="M30 8 C 30 2, 40 2, 40 8 L 40 46 L 44 46 L 44 36 C 44 30, 54 30, 54 36 L 54 48 L 58 48 L 58 40 C 58 34, 68 34, 68 40 L 68 52 L 72 52 L 72 46 C 72 40, 82 40, 82 46 L 82 74 C 82 92, 70 104, 54 104 L 46 104 C 34 104, 26 98, 20 88 L 6 64 C 3 58, 10 52, 16 57 L 30 70 Z" fill="#fff" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
  </svg>
);

const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const t = f - END.start;
  if (t < 0) return null;
  const veil = interpolate(t, [0, 12], [0, 0.82], clamp);
  const rise = (d: number) => {
    const k = interpolate(t, [d, d + 14], [0, 1], { ...clamp, easing: easeIn });
    return { opacity: k, transform: `translateY(${(1 - k) * 40}px)` };
  };
  // the tap: the pointer arrives, presses at TAP, the button turns grey "SUBSCRIBED" and the bell rings
  const TAP = 78;
  const arrive = interpolate(t, [52, TAP - 4], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const press = interpolate(t, [TAP - 4, TAP, TAP + 6], [0, 1, 0], clamp);
  const done = t >= TAP;
  const ptrOut = interpolate(t, [TAP + 16, TAP + 30], [1, 0], clamp);
  const ring = done ? Math.sin((t - TAP) * 0.9) * 22 * Math.max(0, 1 - (t - TAP) / 36) : 0;
  const pulse = !done ? 1 + Math.max(0, Math.sin((t - 30) / 5)) * 0.03 : 1 + press * -0.05;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${veil})` }} />
      <div style={{ position: "absolute", left: 40, right: 40, top: 215, textAlign: "center", ...rise(4) }}>
        <Heavy size={96}>Watch the</Heavy>
        <Heavy size={112} color={GOLD}>
          full story
        </Heavy>
      </div>
      {/* the film's cover, with a play button */}
      <div style={{ position: "absolute", left: 90, top: 520, width: 900, height: 506, borderRadius: 26, overflow: "hidden", boxShadow: "0 0 0 4px rgba(255,255,255,0.9), 0 24px 60px rgba(0,0,0,0.8)", ...rise(12) }}>
        <Img src={staticFile("trailer/thumb.jpg")} style={{ width: 900, height: 506, display: "block" }} />
        <div style={{ position: "absolute", left: 450 - 70, top: 253 - 50, width: 140, height: 100, borderRadius: 28, background: RED, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 8px 24px rgba(0,0,0,0.6)" }}>
          <svg width={48} height={52} viewBox="0 0 48 52">
            <path d="M4 2 L 46 26 L 4 50 Z" fill="#fff" />
          </svg>
        </div>
        <div style={{ position: "absolute", right: 16, bottom: 14, background: "rgba(0,0,0,0.85)", color: "#fff", fontFamily: heavy, fontWeight: 700, fontSize: 30, padding: "4px 12px", borderRadius: 8 }}>11:10</div>
      </div>
      <div style={{ position: "absolute", left: 40, right: 40, top: 1062, textAlign: "center", ...rise(20) }}>
        <Heavy size={56}>11 minutes · 4K · on YouTube</Heavy>
      </div>
      {/* the channel and its subscribe button */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1190, display: "flex", justifyContent: "center", ...rise(30) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, background: "rgba(20,20,24,0.92)", borderRadius: 80, padding: "18px 22px 18px 18px", boxShadow: "0 0 0 2px rgba(255,255,255,0.18), 0 16px 40px rgba(0,0,0,0.7)" }}>
          <div style={{ width: 104, height: 104, borderRadius: 52, overflow: "hidden", boxShadow: "0 0 0 3px #ffc93c" }}>
            <Img src={staticFile("trailer/thumb.jpg")} style={{ height: 150, maxWidth: "none", marginLeft: -143, marginTop: -18 }} />
          </div>
          <div>
            <div style={{ fontFamily: heavy, fontWeight: 800, fontSize: 40, color: "#fff", lineHeight: 1.1 }}>Called to Serve</div>
            <div style={{ fontFamily: heavy, fontWeight: 700, fontSize: 28, color: "rgba(255,255,255,0.65)" }}>@CalledtoServe</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginLeft: 10, padding: "20px 34px", borderRadius: 50, background: done ? "#3a3a3f" : RED, transform: `scale(${pulse})`, fontFamily: heavy, fontWeight: 800, fontSize: 38, color: "#fff", letterSpacing: 0.5 }}>
            {done ? <Bell swing={ring} /> : null}
            {done ? "SUBSCRIBED" : "SUBSCRIBE"}
          </div>
        </div>
      </div>
      {arrive > 0 && ptrOut > 0 ? (
        <div style={{ position: "absolute", left: interpolate(arrive, [0, 1], [1100, 770]), top: interpolate(arrive, [0, 1], [1700, 1262]), opacity: ptrOut }}>
          <Pointer press={press} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------- sound ----------
// the music: a minute of the film's finale (cue6) that builds to its climax under the end card and
// ends on the phrase at 2:00 (faded over the last 20 frames); about 13 dB under the voice while it
// speaks, up in the fast-forwards and the end card
const MUSIC_END = 120.0;
const speaking = (f: number) => {
  let d = 0;
  for (const s of SEGS) {
    if (s.kind !== "vo") continue;
    const a = s.start + Math.round((s.vo_at ?? 0) * FPS);
    const b = a + Math.round((s.vo_len ?? 0) * FPS);
    if (f < a - 10 || f > b + 16) continue;
    d = Math.max(d, interpolate(f, [a - 6, a, b, b + 14], [0, 1, 1, 0], clamp));
  }
  return d;
};
const musicVol = (f: number) => {
  const under = db(-13);
  const up = f >= END.start ? db(-1) : db(-5);
  const s = speaking(f);
  const fade = interpolate(f, [TRAILER_FRAMES - 20, TRAILER_FRAMES - 1], [1, 0], clamp);
  return (under * s + up * (1 - s)) * fade;
};

const Sound: React.FC = () => (
  <>
    <Audio src={staticFile("audio/music/cue6.flac")} trimBefore={Math.round(MUSIC_END * FPS) - TRAILER_FRAMES} volume={musicVol} />
    {SEGS.filter((s) => s.kind === "vo").map((s) => (
      <Sequence key={s.k} from={s.start + Math.round((s.vo_at ?? 0) * FPS)} layout="none">
        <Audio src={staticFile(`trailer/${s.vo}`)} volume={1} />
      </Sequence>
    ))}
    <Sequence from={END.start + 76} layout="none">
      <Audio src={staticFile("audio/sfx/tap.wav")} volume={0.9} />
    </Sequence>
    {plan.sfx.map((x, i) => (
      <Sequence key={`fx${i}`} from={Math.round(x.at * FPS)} layout="none">
        <Audio src={staticFile(`audio/sfx/${x.file}.wav`)} volume={x.vol} />
      </Sequence>
    ))}
  </>
);

// ---------- the composition ----------
export const Trailer: React.FC = () => {
  const f = useCurrentFrame();
  const seg = [...SEGS].reverse().find((s) => f >= s.start) ?? SEGS[0];
  const t = f - seg.start;
  // a cut: the picture punches in 4% and settles, with a short flash
  const punch = seg.k === 0 ? 1 : interpolate(t, [0, 9], [1.04, 1], { ...clamp, easing: easeIn });
  const flash = seg.k === 0 ? 0 : interpolate(t, [0, 5], [0.22, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${punch})` }}>
        <OffthreadVideo src={staticFile("trailer/base.mp4")} muted />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      {seg.kind !== "end" ? (
        <>
          <Year seg={seg} f={f} />
          <Captions seg={seg} f={f} />
        </>
      ) : null}
      <Title f={f} />
      <EndCard f={f} />
      <Sound />
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile } from "remotion";
import images from "../../data/images.json";
import { colors, fonts } from "../../theme";
import { Cue, useShot, useT } from "../shot";
import { prog } from "../time";

const SIZES = images as unknown as Record<string, [number, number]>;
const GRADE: Record<string, string> = {
  none: "none",
  warm: "sepia(0.18) saturate(0.95) contrast(1.06) brightness(0.98)",
  cold: "saturate(0.7) contrast(1.08) brightness(0.92) hue-rotate(-8deg)",
  night: "saturate(0.55) contrast(1.15) brightness(0.62) hue-rotate(-14deg)",
  bw: "grayscale(1) contrast(1.15) brightness(0.95)",
};

export type PhotoNote = { at: number; x: number; y: number; text: string; size?: number; color?: string; rotate?: number };
export type PhotoCircle = { at: number; x: number; y: number; rx: number; ry: number; color?: string };
export type PhotoArrow = { at: number; from: [number, number]; to: [number, number]; color?: string };

/**
 * A painting or photograph framed so it is NEVER cropped: the whole image is
 * fitted inside the frame (over a blurred, darkened copy of itself), and the
 * Ken Burns move stays gentle (max ~8%) and travels toward `focus`, so faces
 * and heads always stay in shot.
 *
 * Layouts:
 *  - "full":  fitted centre-frame
 *  - "left" / "right": fitted into one half; the other half carries the info card
 *  - "print": a framed print dropped onto a dark desk (for small 1890s photochroms)
 * Coordinates for notes / circles are fractions of the IMAGE (0..1).
 */
export const PhotoShot: React.FC<{
  src: string;
  layout?: "full" | "left" | "right" | "print";
  focus?: [number, number];
  zoom?: [number, number];
  grade?: keyof typeof GRADE;
  tag?: { text: string; sub?: string; at?: number };
  credit?: string;
  title?: { text: string; sub?: string; at: number; out?: number; size?: number };
  panel?: React.ReactNode;
  notes?: PhotoNote[];
  circles?: PhotoCircle[];
  arrows?: PhotoArrow[];
  tilt?: number;
  children?: React.ReactNode;
}> = ({ src, layout = "full", focus = [0.5, 0.42], zoom = [1.0, 1.07], grade = "warm", tag, credit, title, panel, notes = [], circles = [], arrows = [], tilt = 0, children }) => {
  const t = useT();
  const { start, end } = useShot();
  const [iw, ih] = SIZES[src.replace(/^img\//, "")] ?? [1600, 1200];
  const W = 1920, H = 1080;
  // Box the image fits into.
  const box = layout === "full" ? { x: 70, y: 50, w: W - 140, h: H - 100 }
    : layout === "left" ? { x: 70, y: 70, w: W * 0.52, h: H - 140 }
    : layout === "right" ? { x: W * 0.46, y: 70, w: W * 0.52 - 40, h: H - 140 }
    : { x: 300, y: 70, w: W - 600, h: H - 300 };
  const s = Math.min(box.w / iw, box.h / ih);
  const w = iw * s, h = ih * s;
  const x = box.x + (box.w - w) / 2, y = box.y + (box.h - h) / 2;
  const life = Math.max(1, end - start + 0.5);
  const k = prog(t, start, life, Easing.inOut(Easing.sin));
  const z = interpolate(k, [0, 1], zoom);
  const rotY = tilt ? interpolate(k, [0, 1], [-tilt, tilt]) : 0;
  const print = layout === "print";
  const printIn = prog(t, start, 0.6, Easing.out(Easing.back(1.3)));
  const pr = print ? (random(src) - 0.5) * 4 : 0;

  return (
    <AbsoluteFill style={{ background: print ? "#17130f" : "#0b0a09", overflow: "hidden" }}>
      {/* Blurred fill so the fitted image never sits on flat black. */}
      {!print ? (
        <Img
          src={staticFile(src)}
          style={{
            position: "absolute", inset: -80, width: W + 160, height: H + 160, objectFit: "cover",
            filter: `blur(46px) brightness(0.42) saturate(0.85)`, scale: String(1 + k * 0.05),
          }}
        />
      ) : (
        <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.16, mixBlendMode: "screen" }} />
      )}
      <AbsoluteFill style={{ perspective: 1800 }}>
        <div
          style={{
            position: "absolute", left: x, top: y, width: w, height: h,
            transformOrigin: `${focus[0] * 100}% ${focus[1] * 100}%`,
            transform: `${print ? `translateY(${(1 - printIn) * 300}px) rotate(${pr + (1 - printIn) * 8}deg)` : ""} rotateY(${rotY}deg) scale(${z})`,
            boxShadow: print ? "0 30px 70px rgba(0,0,0,0.7)" : "0 25px 80px rgba(0,0,0,0.6)",
            outline: print ? "22px solid #efe6d2" : undefined,
          }}
        >
          <Img src={staticFile(src)} style={{ width: "100%", height: "100%", display: "block", filter: GRADE[grade] }} />
          <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            {circles.map((c, i) => {
              const p = prog(t, c.at, 0.7);
              if (p <= 0) return null;
              const N = 70;
              let d = "";
              for (let j = 0; j <= N * p; j++) {
                const a = -Math.PI * 0.6 + (j / N) * Math.PI * 2.2;
                const r = 1 + 0.05 * Math.sin(j * 0.3) + (j / N) * 0.07;
                d += `${j ? "L" : "M"}${(c.x * w + Math.cos(a) * c.rx * w * r).toFixed(1)},${(c.y * h + Math.sin(a) * c.ry * h * r).toFixed(1)}`;
              }
              return <path key={i} d={d} fill="none" stroke={c.color ?? colors.red} strokeWidth={6 / z} strokeLinecap="round" />;
            })}
            {arrows.map((a, i) => {
              const p = prog(t, a.at, 0.5);
              if (p <= 0) return null;
              const x1 = a.from[0] * w, y1 = a.from[1] * h;
              const x2 = x1 + (a.to[0] * w - x1) * p, y2 = y1 + (a.to[1] * h - y1) * p;
              const ang = Math.atan2(y2 - y1, x2 - x1);
              const hx = (d: number) => `${x2 - Math.cos(ang + d) * 22},${y2 - Math.sin(ang + d) * 22}`;
              return (
                <g key={i} stroke={a.color ?? colors.red} strokeWidth={6} strokeLinecap="round" fill="none">
                  <path d={`M${x1},${y1} L${x2},${y2}`} />
                  {p > 0.9 ? <path d={`M${hx(0.5)} L${x2},${y2} L${hx(-0.5)}`} /> : null}
                </g>
              );
            })}
          </svg>
          {notes.map((n, i) => {
            const p = prog(t, n.at, 0.5, Easing.out(Easing.quad));
            if (p <= 0) return null;
            return (
              <div
                key={i}
                style={{
                  position: "absolute", left: `${n.x * 100}%`, top: `${n.y * 100}%`, fontFamily: fonts.hand, fontWeight: 700,
                  fontSize: (n.size ?? 52) / z, color: n.color ?? "#ffd86b", rotate: `${n.rotate ?? -4}deg`, whiteSpace: "nowrap",
                  clipPath: `inset(-30% ${(1 - p) * 100}% -30% -5%)`, textShadow: "0 2px 6px rgba(0,0,0,0.8)",
                }}
              >
                {n.text}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {panel ? (
        <div style={{ position: "absolute", top: 0, bottom: 0, width: 1920 * 0.42, left: layout === "left" ? 1920 * 0.57 : 70, display: "flex", alignItems: "center" }}>
          {panel}
        </div>
      ) : null}
      {title ? <BigTitle {...title} /> : null}
      {tag ? <ArtTag text={tag.text} sub={tag.sub} at={tag.at ?? start + 0.5} align={layout === "right" ? "left" : "right"} /> : null}
      {credit ? (
        <div style={{ position: "absolute", right: 34, bottom: 26, fontFamily: fonts.label, fontSize: 18, letterSpacing: 2, color: "rgba(239,230,210,0.55)" }}>{credit}</div>
      ) : null}
      {children}
      {circles.map((c, i) => <Cue key={i} at={c.at} sfx="marker" vol={0.45} />)}
      {notes.map((n, i) => <Cue key={`n${i}`} at={n.at} sfx="marker" vol={0.3} />)}
      {print ? <Cue at={start + 0.05} sfx="paper" vol={0.5} /> : null}
    </AbsoluteFill>
  );
};

/** Lower-left museum-style label: title + artist/date. */
export const ArtTag: React.FC<{ text: string; sub?: string; at: number; align?: "left" | "right" }> = ({ text, sub, at, align = "left" }) => {
  const t = useT();
  const p = prog(t, at, 0.6, Easing.out(Easing.cubic));
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", [align]: 70, bottom: 64, textAlign: align, clipPath: align === "left" ? `inset(0 ${(1 - p) * 100}% 0 0)` : `inset(0 0 0 ${(1 - p) * 100}%)` }}>
      <div style={{ width: 70, height: 4, background: colors.red, marginBottom: 12, marginLeft: align === "right" ? "auto" : 0 }} />
      <div style={{ fontFamily: fonts.label, fontWeight: 600, fontSize: 34, letterSpacing: 4, color: colors.paper, textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>{text}</div>
      {sub ? <div style={{ fontFamily: fonts.serifItalic, fontSize: 28, color: "rgba(239,230,210,0.8)", marginTop: 2, textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>{sub}</div> : null}
    </div>
  );
};

/** Big centred title over an image (e.g. "63 BC"). */
export const BigTitle: React.FC<{ text: string; sub?: string; at: number; out?: number; size?: number }> = ({ text, sub, at, out, size = 190 }) => {
  const t = useT();
  const p = prog(t, at, 0.35, Easing.out(Easing.back(1.6)));
  const o = out === undefined ? 1 : 1 - prog(t, out, 0.4);
  if (p <= 0 || o <= 0) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: size, letterSpacing: 8, color: colors.paper, scale: String(interpolate(p, [0, 1], [1.6, 1])), opacity: Math.min(1, p * 2), textShadow: "0 10px 50px rgba(0,0,0,0.85)" }}>
        {text}
      </div>
      {sub ? <div style={{ fontFamily: fonts.type, fontSize: 40, letterSpacing: 4, color: colors.paper, background: "rgba(200,48,42,0.92)", padding: "6px 18px", marginTop: 10, opacity: prog(t, at + 0.3, 0.3) }}>{sub}</div> : null}
      <Cue at={at} sfx="thud" vol={0.6} />
    </AbsoluteFill>
  );
};

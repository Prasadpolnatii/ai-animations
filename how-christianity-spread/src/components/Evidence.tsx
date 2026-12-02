import React from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { body, display, ui } from "../fonts";
import { EVIDENCE, Evidence as EvidenceT, Mark, Plate } from "../scenes";
import { GOLD, HEIGHT, WIDTH } from "../timeline";
import { Chip } from "./Overlays";

// The evidence moments (they replace the old hero cards): the real object, full screen. A museum
// photo (public domain or CC, credited on screen and in the description) fills the frame with a
// slow push-in; our marks draw on top of it on the spoken word (a ring round the cross, a box round
// a line); the title sits as a lower third with a gold bar, no box. The map dips away under it and
// comes back after. Motion: in over 12 frames (blur 10 px -> 0, scale 1.06 -> 1), out over 9.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const cardIn = Easing.bezier(0.16, 1, 0.3, 1);
const draw = Easing.bezier(0.45, 0, 0.25, 1);

// Where a plate's image sits on screen: "object" = a lit object on black, contained in the upper
// frame; "photo" = a photograph filling the frame
const camEase = Easing.bezier(0.65, 0, 0.35, 1);
const fitIn = (w: number, h: number, [bx, by, bw, bh]: [number, number, number, number]) => {
  const k = Math.min(bw / w, bh / h);
  return { k, x: bx + (bw - w * k) / 2, y: by + (bh - h * k) / 2 };
};
const placeOf = (p: Plate, frame: number) => {
  const [w, h] = p.size;
  if (p.fit === "photo") {
    const k = Math.max(WIDTH / w, HEIGHT / h);
    // anchor: a tall photo is framed on its focus (e.g. the top of a stele), not its middle
    const fy = p.anchor ? Math.min(0, Math.max(HEIGHT - h * k, HEIGHT / 2 - (p.focus?.[1] ?? 0.5) * h * k)) : (HEIGHT - h * k) / 2;
    return { k, x: (WIDTH - w * k) / 2, y: fy };
  }
  // boxes: the plate moves between screen boxes [x, y, w, h] (a before-and-after pair)
  if (p.boxes && p.boxes.length) {
    let k = 0;
    while (k < p.boxes.length - 1 && frame >= p.boxes[k + 1].f) k++;
    const a = p.boxes[k];
    const b = p.boxes[k + 1];
    if (!b || frame <= a.f) return fitIn(w, h, a.rect);
    const t = interpolate(frame, [b.f - (b.dur ?? 24), b.f], [0, 1], { ...clamp, easing: camEase });
    const r = a.rect.map((v, n) => v + (b.rect[n] - v) * t) as [number, number, number, number];
    return fitIn(w, h, r);
  }
  return fitIn(w, h, [210, 44, 1500, 740]);
};

// A mark on the photo, drawn on its spoken word. Positions are fractions of the image (0..1);
// ring radius is a fraction of the image width.
const MarkView: React.FC<{ m: Mark; frame: number; x: number; y: number; W: number; H: number }> = ({ m, frame, x, y, W, H }) => {
  const t = interpolate(frame, [m.f, m.f + 18], [0, 1], { ...clamp, easing: draw });
  if (t <= 0) return null;
  const lab = interpolate(frame, [m.f + 10, m.f + 22], [0, 1], { ...clamp, easing: cardIn });
  const X = (u: number) => x + u * W;
  const Y = (v: number) => y + v * H;
  const la = m.labelAt ?? m.at;
  const label = m.label ? (
    <text x={X(la[0])} y={Y(la[1])} textAnchor="middle" fill="#ffffff" fillOpacity={lab} stroke="#05060b" strokeOpacity={0.75 * lab} strokeWidth={7} paintOrder="stroke" fontFamily={ui} fontWeight={800} fontSize={26} letterSpacing={3}>
      {m.label}
    </text>
  ) : null;
  if (m.kind === "ring") {
    const cx = X(m.at[0]);
    const cy = Y(m.at[1]);
    const r = (m.r ?? 0.1) * W;
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={GOLD} strokeOpacity={0.4} strokeWidth={12} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t} transform={`rotate(-90 ${cx} ${cy})`} style={{ filter: "blur(5px)" }} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={GOLD} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t} transform={`rotate(-90 ${cx} ${cy})`} />
        {label}
      </g>
    );
  }
  const [bx, by, bw, bh] = m.rect ?? [0, 0, 0, 0];
  return (
    <g>
      <rect x={X(bx)} y={Y(by)} width={bw * W} height={bh * H} rx={6} fill={GOLD} fillOpacity={0.12 * t} stroke={GOLD} strokeWidth={3.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t} />
      {label}
    </g>
  );
};

const PlateView: React.FC<{ p: Plate; frame: number; fadeIn: number; fadeOut: number }> = ({ p, frame, fadeIn, fadeOut }) => {
  if (frame < p.from || frame > p.to) return null;
  const i = interpolate(frame, [p.from, p.from + fadeIn], [0, 1], { ...clamp, easing: cardIn });
  const o = interpolate(frame, [p.to - fadeOut, p.to], [1, 0], clamp);
  const { k, x, y } = placeOf(p, frame);
  const [w, h] = p.size;
  // the slow push toward the plate's focus point
  const z = p.zoom ?? [1, 1.06];
  const push = interpolate(frame, [p.from, p.to], [z[0], z[1]], clamp) * (1.06 - 0.06 * i);
  const fx = x + (p.focus?.[0] ?? 0.5) * w * k;
  const fy = y + (p.focus?.[1] ?? 0.5) * h * k;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: Math.min(i, o), filter: `blur(${(1 - i) * 10}px)`, transform: `scale(${push})`, transformOrigin: `${fx}px ${fy}px` }}>
      <Img src={staticFile(p.file)} style={{ position: "absolute", left: x, top: y, width: w * k, height: h * k, filter: p.fit === "photo" ? undefined : "drop-shadow(0 24px 40px rgba(0,0,0,0.75)) drop-shadow(0 0 60px rgba(255,201,60,0.12))" }} />
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {(p.marks ?? []).map((m, n) => (
          <MarkView key={n} m={m} frame={frame} x={x} y={y} W={w * k} H={h * k} />
        ))}
      </svg>
    </div>
  );
};

const EvidenceView: React.FC<{ e: EvidenceT; frame: number }> = ({ e, frame }) => {
  if (frame < e.from || frame > e.to) return null;
  const bg = interpolate(frame, [e.from, e.from + 10, e.to - 9, e.to], [0, 1, 1, 0], clamp);
  const lt = interpolate(frame, [e.from + 8, e.from + 22], [0, 1], { ...clamp, easing: cardIn });
  const ltOut = interpolate(frame, [e.to - 9, e.to], [1, 0], clamp);
  const ltOp = Math.min(lt, ltOut);
  const credit = e.plates.filter((p) => frame >= p.from && frame <= p.to).map((p) => p.credit).join("   ·   ");
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* the room: near-black with a soft pool of light where the object sits */}
      <div style={{ position: "absolute", inset: 0, opacity: bg, background: "radial-gradient(ellipse at 50% 42%, #23242c 0%, #101118 45%, #050608 100%)" }} />
      {e.plates.map((p, n) => (
        <PlateView key={n} p={p} frame={frame} fadeIn={n === 0 ? 12 : 16} fadeOut={n === e.plates.length - 1 ? 9 : 16} />
      ))}
      {/* vignette and a floor shade for the lower third */}
      <div style={{ position: "absolute", inset: 0, opacity: bg, background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 340, opacity: bg, background: "linear-gradient(to top, rgba(4,5,9,0.92), rgba(4,5,9,0))" }} />
      <div style={{ position: "absolute", left: 64, bottom: 132, opacity: ltOp, transform: `translateY(${(1 - lt) * 40}px)`, display: "flex", gap: 22 }}>
        <div style={{ width: 5, background: GOLD, borderRadius: 3 }} />
        <div>
          <div style={{ marginBottom: 10 }}>
            {e.tags.map((t) => (
              <Chip key={t} tag={t} />
            ))}
          </div>
          <div style={{ fontFamily: display, fontWeight: 700, fontSize: 56, letterSpacing: 2, color: "#ffffff", lineHeight: 1.05, textShadow: "0 4px 18px rgba(0,0,0,0.8)" }}>{e.title}</div>
          <div style={{ fontFamily: body, fontSize: 24, color: "rgba(255,255,255,0.8)", marginTop: 8 }}>{e.source}</div>
        </div>
      </div>
      <div style={{ position: "absolute", right: 64, bottom: 100, opacity: 0.7 * ltOp, fontFamily: body, fontSize: 15, color: "#ffffff", textAlign: "right", textShadow: "0 1px 4px rgba(0,0,0,0.9)" }}>{credit}</div>
    </div>
  );
};

export const EvidenceLayer: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {EVIDENCE.map((e) => (
        <EvidenceView key={e.id} e={e} frame={frame} />
      ))}
    </>
  );
};

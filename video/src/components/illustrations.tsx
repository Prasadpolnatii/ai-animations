/**
 * Stylised reconstructions of events nobody photographed. Built only from the public-domain 1898
 * drawing of the stele, and always tagged "Illustration" on screen.
 */
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { assets } from "../data";
import { C } from "../theme";
import { clamp, easeOut } from "./primitives";
import { IllustrationTag } from "./editorial";

const DRAWING = assets.mesha_drawing;
// Stele box: the drawing's aspect (1977 x 3003), centred.
const H = 940;
const W = Math.round((H * DRAWING.w) / DRAWING.h);
export const STELE_BOX = { left: (1920 - W) / 2, top: 70, width: W, height: H };

const steleImg = (style?: React.CSSProperties) => (
  <Img
    src={staticFile(DRAWING.src)}
    style={{
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "fill",
      // the drawing inverted and toned: a dark stone with pale letters
      filter: "invert(1) sepia(0.35) brightness(0.85) contrast(1.15)",
      ...style,
    }}
  />
);

/** Deterministic jitter so every render is identical. */
const rnd = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// 4x5 jittered lattice -> 12 fragments that tile the stone exactly (shared vertices).
const NX = 3;
const NY = 4;
const lattice = Array.from({ length: NY + 1 }, (_, j) =>
  Array.from({ length: NX + 1 }, (_, i) => {
    const edge = i === 0 || j === 0 || i === NX || j === NY;
    return [i / NX + (edge ? 0 : (rnd(i, j) - 0.5) * 0.3), j / NY + (edge ? 0 : (rnd(j, i) - 0.5) * 0.2)];
  }),
);
const mid = (p0: number[], q0: number[]) => {
  // canonical edge direction, so both neighbouring fragments compute the very same jagged point
  const [p, q] = p0[0] < q0[0] || (p0[0] === q0[0] && p0[1] < q0[1]) ? [p0, q0] : [q0, p0];
  const k = rnd(p[0] + q[0], p[1] + q[1]);
  const onBorder = (p[0] === q[0] && (p[0] === 0 || p[0] === 1)) || (p[1] === q[1] && (p[1] === 0 || p[1] === 1));
  const dx = q[1] - p[1];
  const dy = p[0] - q[0];
  const off = onBorder ? 0 : (k - 0.5) * 0.45;
  return [(p[0] + q[0]) / 2 + dx * off, (p[1] + q[1]) / 2 + dy * off];
};
const cells = (() => {
  const out: { poly: number[][]; cx: number; cy: number }[] = [];
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) {
      const a = lattice[j][i];
      const b = lattice[j][i + 1];
      const c = lattice[j + 1][i + 1];
      const d = lattice[j + 1][i];
      const poly = [a, mid(a, b), b, mid(b, c), c, mid(c, d), d, mid(d, a)];
      out.push({ poly, cx: (a[0] + c[0]) / 2, cy: (a[1] + c[1]) / 2 });
    }
  return out;
})();
const crackPaths = (() => {
  const segs: string[] = [];
  for (let j = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++) {
      const p = lattice[j][i];
      if (i < NX && j > 0 && j < NY) {
        const q = lattice[j][i + 1];
        const m = mid(p, q);
        segs.push(`M${p[0] * W} ${p[1] * H} L${m[0] * W} ${m[1] * H} L${q[0] * W} ${q[1] * H}`);
      }
      if (j < NY && i > 0 && i < NX) {
        const q = lattice[j + 1][i];
        const m = mid(p, q);
        segs.push(`M${p[0] * W} ${p[1] * H} L${m[0] * W} ${m[1] * H} L${q[0] * W} ${q[1] * H}`);
      }
    }
  return segs;
})();

/** Fire-lit stone that cracks (crackF) and shatters (shatterF). Frames are local. */
export const ShatteringStele: React.FC<{ fireF?: number; crackF: number; shatterF: number; reverse?: boolean }> = ({
  fireF = 0,
  crackF,
  shatterF,
  reverse = false,
}) => {
  const f = useCurrentFrame();
  const flicker = 0.75 + 0.25 * Math.sin(f / 2.3) * Math.sin(f / 5.1 + 1);
  const fire = interpolate(f, [fireF, fireF + 30], [0, 1], clamp) * interpolate(f, [shatterF, shatterF + 40], [1, 0.35], clamp);
  const crack = interpolate(f, [crackF, crackF + 26], [0, 1], { ...clamp, easing: easeOut });
  let burst = interpolate(f, [shatterF, shatterF + 45], [0, 1], { ...clamp, easing: easeOut });
  if (reverse) burst = 1 - burst;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 108%, rgba(255,118,36,${0.55 * fire * flicker}), rgba(160,50,10,${0.2 * fire}) 38%, rgba(0,0,0,0) 70%)`,
        }}
      />
      <div style={{ position: "absolute", ...STELE_BOX }}>
        {cells.map((c, k) => {
          const dx = (c.cx - 0.5) * 260 * burst + (rnd(k, 3) - 0.5) * 60 * burst;
          const dy = (c.cy - 0.45) * 200 * burst + 120 * burst * burst;
          const rot = (rnd(k, 9) - 0.5) * 24 * burst;
          return (
            <div
              key={k}
              style={{
                position: "absolute",
                inset: 0,
                clipPath: `polygon(${c.poly.map((p) => `${(p[0] * 100).toFixed(2)}% ${(p[1] * 100).toFixed(2)}%`).join(",")})`,
                translate: `${dx}px ${dy}px`,
                rotate: `${rot}deg`,
                transformOrigin: `${c.cx * 100}% ${c.cy * 100}%`,
                opacity: 1 - 0.25 * burst,
              }}
            >
              {steleImg({ filter: `invert(1) sepia(${0.35 + 0.4 * fire}) brightness(${0.85 + 0.25 * fire * flicker}) contrast(1.15)` })}
            </div>
          );
        })}
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 1 - burst }}>
          {crackPaths.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={`rgba(255,${170 + 60 * (1 - crack)},120,0.9)`}
              strokeWidth={3}
              strokeDasharray={400}
              strokeDashoffset={400 * (1 - interpolate(crack, [i / crackPaths.length / 2, 0.5 + i / crackPaths.length / 2], [0, 1], clamp))}
              style={{ filter: "drop-shadow(0 0 6px rgba(255,140,40,0.9))" }}
            />
          ))}
        </svg>
      </div>
      <IllustrationTag note="after M. Lidzbarski's drawing of the stele (1898, public domain)" />
    </AbsoluteFill>
  );
};

/** Wet paper pressed onto the stone (pressF), then torn off in pieces (tearF). Frames are local. */
export const SqueezeTear: React.FC<{ pressF: number; tearF: number; settleF: number }> = ({ pressF, tearF, settleF }) => {
  const f = useCurrentFrame();
  const press = interpolate(f, [pressF, pressF + 30], [0, 1], { ...clamp, easing: easeOut });
  const tear = interpolate(f, [tearF, tearF + 22], [0, 1], { ...clamp, easing: easeOut });
  const settle = interpolate(f, [settleF, settleF + 40], [0, 1], { ...clamp, easing: easeOut });
  const pieces = [
    { clip: "polygon(0% 0%, 54% 0%, 49% 18%, 57% 33%, 47% 51%, 55% 68%, 44% 100%, 0% 100%)", dx: -190, dy: -30, rot: -7 },
    { clip: "polygon(54% 0%, 100% 0%, 100% 62%, 78% 58%, 55% 68%, 47% 51%, 57% 33%, 49% 18%)", dx: 210, dy: -70, rot: 6 },
    { clip: "polygon(55% 68%, 78% 58%, 100% 62%, 100% 100%, 44% 100%)", dx: 150, dy: 150, rot: 11 },
  ];
  const stone = 1 - 0.4 * press;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <div style={{ position: "absolute", ...STELE_BOX, opacity: stone }}>{steleImg()}</div>
      {pieces.map((p, k) => (
        <div
          key={k}
          style={{
            position: "absolute",
            ...STELE_BOX,
            clipPath: p.clip,
            translate: `${p.dx * tear}px ${p.dy * tear + (1 - press) * -1100 + 40 * settle}px`,
            rotate: `${p.rot * tear + (k - 1) * 2 * settle}deg`,
            opacity: press,
          }}
        >
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(170deg, #e9e0c8, #d9cfb3)" }} />
          {/* the letters pressed into the wet paper */}
          <Img
            src={staticFile(DRAWING.src)}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "fill", mixBlendMode: "multiply", opacity: 0.32 * press }}
          />
          <div style={{ position: "absolute", inset: 0, background: `rgba(120,100,70,${0.25 * settle})` }} />
        </div>
      ))}
      <IllustrationTag note="the paper squeeze of 1869, reconstructed" />
    </AbsoluteFill>
  );
};

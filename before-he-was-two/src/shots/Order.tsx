import React, { useMemo } from "react";
import { PinLabel, flicker, rng } from "../three/kit";
import { JOURNEY_COLORS } from "../data";
import { Cam2D, Stage, bezierWalker, camPoint, camTransform, clamp01, pathOf, ramp, shotTime, useStage } from "./stage";

// Matthew 2:13-16, Herod's order. Night over Bethlehem; the Herodium on the skyline, 5 km away.
// "Herod was furious": the fortress flares red. "He ordered...": a file of torches leaves it on the
// road to the town, and a red ring takes in "Bethlehem and all its vicinity" (2:16). "But Joseph had
// been warned": one window glows gold. "They left that night": their lantern slips out of the town
// to the south-west, its trail dashed in the colour of the road to Egypt. No violence is shown: the
// torches reach the town after the family has gone, and its lights go out.

const T = (word?: string, fb = 0) => shotTime("order", "b10", word, fb);
type Pt = [number, number];

const ridgeY = (x: number) => 1300 + ((x - 360) / 420) ** 2 * 110;

const ROAD: Pt[] = [
  [800, 1110],
  [760, 1170],
  [700, 1200],
  [650, 1235],
  [600, 1270],
  [580, 1300],
  [540, 1322],
];
const road = bezierWalker(ROAD);

const HOUSE: Pt = [330, ridgeY(330) + 6]; // the family's window
const EXIT: Pt[] = [
  [HOUSE[0], HOUSE[1] + 14],
  [280, 1360],
  [200, 1390],
  [140, 1450],
  [60, 1500],
  [-20, 1540],
  [-120, 1590],
];
const exit = bezierWalker(EXIT);
const TRAIL = JOURNEY_COLORS[1]; // the flight to Egypt on the map

type House = { x: number; y: number; w: number; h: number; dome: boolean; win: [number, number][]; k: number };
const HOUSES: House[] = (() => {
  const r = rng(8);
  const out: House[] = [];
  for (let i = 0; i < 70; i++) {
    const x = -240 + r() * 900;
    const w = 34 + r() * 52;
    const h = 26 + r() * 40;
    const y = ridgeY(x + w / 2) + 4 + r() * 46;
    const win: [number, number][] = [];
    const n = r() < 0.75 ? 1 + Math.floor(r() * 2) : 0;
    for (let j = 0; j < n; j++) win.push([x + 6 + r() * (w - 16), y - h + 8 + r() * (h - 20)]);
    out.push({ x, y, w, h, dome: r() < 0.12, win, k: r() });
  }
  return out.sort((a, b) => a.y - b.y);
})();

const Stars: React.FC<{ t: number }> = ({ t }) => {
  const s = useMemo(() => {
    const r = rng(14);
    return Array.from({ length: 170 }, () => [-700 + r() * 2500, r() * 1080, 0.6 + r() * 1.8, r() * 6]);
  }, []);
  return (
    <>
      {s.map(([x, y, rad, ph], i) => (
        <circle key={i} cx={x} cy={y} r={rad} fill="#dfe7ff" opacity={(0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.7 + ph))) * (1 - y / 1300)} />
      ))}
    </>
  );
};

// Joseph leading the donkey, Mary riding with the child; a lantern in Joseph's hand
const Family: React.FC<{ t: number; walking: number }> = ({ t, walking }) => {
  const step = t * 7.5;
  const bob = Math.abs(Math.sin(step)) * 2.2 * walking;
  const leg = (ph: number) => Math.sin(step + ph) * 7 * walking;
  return (
    <g>
      {/* the donkey */}
      <g transform={`translate(26 ${-bob * 0.6})`}>
        {[0, Math.PI, Math.PI / 2, (3 * Math.PI) / 2].map((ph, i) => (
          <line key={i} x1={i < 2 ? -14 : 14} y1={-18} x2={(i < 2 ? -14 : 14) + leg(ph)} y2={0} stroke="#070b18" strokeWidth={4} strokeLinecap="round" />
        ))}
        <ellipse cx={0} cy={-24} rx={22} ry={10} fill="#070b18" />
        <path d="M-18 -28 L-30 -44 L-38 -42 L-30 -26 Z" fill="#070b18" />
        <path d="M-30 -44 L-28 -54 L-25 -44 Z" fill="#070b18" />
        {/* Mary and the child */}
        <path d="M-6 -30 L-4 -60 C-4 -70 8 -70 8 -60 L10 -30 Z" fill="#0b1226" />
        <circle cx={2} cy={-72} r={7} fill="#0b1226" />
      </g>
      {/* Joseph with his staff and the lantern */}
      <g transform={`translate(-18 ${-bob})`}>
        <line x1={-4} y1={-26} x2={-4 + leg(0)} y2={0} stroke="#070b18" strokeWidth={5} strokeLinecap="round" />
        <line x1={4} y1={-26} x2={4 + leg(Math.PI)} y2={0} stroke="#070b18" strokeWidth={5} strokeLinecap="round" />
        <path d="M-9 -24 L-6 -62 C-6 -70 6 -70 6 -62 L9 -24 Z" fill="#070b18" />
        <circle cx={0} cy={-73} r={7.5} fill="#070b18" />
        <line x1={9} y1={-60} x2={14} y2={2} stroke="#070b18" strokeWidth={3} />
        <line x1={-7} y1={-50} x2={-16} y2={-36} stroke="#070b18" strokeWidth={3.5} />
        <circle cx={-17} cy={-31} r={4.5} fill="#ffd27a" />
      </g>
    </g>
  );
};

export const OrderShot: React.FC = () => {
  const { t, toFrac } = useStage();
  const tFurious = T("furious", 0.64);
  const tHe = T("he", 1.875);
  const tBeth = T("bethlehem", 3.32);
  const tBut = T("but", 6.615);
  const tLeft = T("left", 8.76);

  const cam: Cam2D = {
    fx: 620 - 260 * ramp(t, tBut, tLeft + 3.4),
    fy: 1150 + 210 * ramp(t, tBut, tLeft + 3.4),
    z: 1 + 0.32 * ramp(t, 0, 12.3),
  };
  const W = 0.85; // the depth of the world layer (Herodium, road, town)

  // Herod's anger
  const flare = ramp(t, tFurious - 0.25, tFurious + 0.35) * (1 - 0.45 * ramp(t, tFurious + 0.5, tFurious + 2.2));
  const pulse = 0.85 + 0.15 * Math.sin(t * 5.2);
  // the torches on the road: they reach the edge of town near the end, after the family is gone
  const march = ramp(t, tHe + 0.3, 11.6);
  // the ring round Bethlehem and its district
  const ring = ramp(t, tBeth - 0.15, tBeth + 1.1);
  const ringFade = 1 - 0.55 * ramp(t, tBut - 0.2, tBut + 0.8);
  const beat = 0.75 + 0.25 * Math.pow(Math.max(0, Math.sin(t * 2.4)), 6);
  // the warning and the window
  const warn = ramp(t, tBut + 0.1, tBut + 1.0);
  const sparkle = clamp01((t - tBut - 0.2) / 0.4) * (1 - clamp01((t - tBut - 2.4) / 0.8));
  // the family leaves
  const go = clamp01((t - tLeft + 0.25) / 4.2) ** 1.15;
  const [fx, fy] = exit.at(go);
  const famScale = 1.0 + 0.7 * go;
  // the town's lights go out as the torches arrive
  const out = (x: number) => ramp(t, 10.9 + (560 - x) / 900, 11.6 + (560 - x) / 900);

  const trail = useMemo(() => Array.from({ length: 121 }, (_, i) => exit.at(i / 120)), []);
  const shown = trail.slice(0, Math.max(1, Math.round(go * 120)) + 1);

  const herod = camPoint(cam, 860, 900, W);
  const herodF = toFrac(herod.x, herod.y);
  const beth = camPoint(cam, 380, 1250, W);
  const bethF = toFrac(beth.x, beth.y);

  return (
    <Stage
      background="#050914"
      vignette={0.62}
      overlay={
        <>
          <PinLabel x={herodF.x} y={herodF.y} text="The Herodium" t={t} at={tFurious - 0.5} until={tHe + 0.4} dy={-60} />
          <PinLabel x={bethF.x} y={bethF.y} text="Bethlehem" t={t} at={tBeth} until={tBut - 0.3} dy={-90} />
        </>
      }
    >
      <defs>
        <linearGradient id="od-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#03060f" />
          <stop offset="0.42" stopColor="#0b1530" />
          <stop offset="0.57" stopColor="#1a2a52" />
          <stop offset="1" stopColor="#0d1630" />
        </linearGradient>
        <radialGradient id="od-moon">
          <stop offset="0" stopColor="#f3f6ff" stopOpacity="0.9" />
          <stop offset="0.12" stopColor="#c9d6ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#7f95d8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="od-red">
          <stop offset="0" stopColor="#ff4a2a" stopOpacity="0.85" />
          <stop offset="0.3" stopColor="#d1261a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#7a0f10" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="od-ring">
          <stop offset="0" stopColor="#ff3b30" stopOpacity="0.0" />
          <stop offset="0.75" stopColor="#ff3b30" stopOpacity="0.1" />
          <stop offset="1" stopColor="#ff3b30" stopOpacity="0.28" />
        </radialGradient>
        <radialGradient id="od-gold">
          <stop offset="0" stopColor="#fff1c2" stopOpacity="1" />
          <stop offset="0.25" stopColor="#ffc93c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb02e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="od-torch">
          <stop offset="0" stopColor="#ffd08a" stopOpacity="1" />
          <stop offset="0.3" stopColor="#ff6a2a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff4a1a" stopOpacity="0" />
        </radialGradient>
        <filter id="od-cloud" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="26" />
        </filter>
        <linearGradient id="od-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141f42" />
          <stop offset="1" stopColor="#070b18" />
        </linearGradient>
      </defs>

      {/* the night sky, the moon, slow clouds */}
      <rect x={-700} y={0} width={2500} height={1920} fill="url(#od-sky)" />
      <g transform={camTransform(cam, 0.1)}>
        <Stars t={t} />
        <circle cx={170} cy={640} r={420} fill="url(#od-moon)" />
        <circle cx={170} cy={640} r={58} fill="#eef2ff" />
        <circle cx={150} cy={628} r={12} fill="#d6dcf0" opacity={0.6} />
        <circle cx={188} cy={660} r={8} fill="#d6dcf0" opacity={0.5} />
      </g>
      <g transform={camTransform(cam, 0.2)} filter="url(#od-cloud)">
        {[
          [-200, 560, 380, 50],
          [420, 720, 320, 40],
          [980, 540, 420, 60],
          [60, 860, 260, 30],
          [1400, 780, 360, 44],
        ].map(([x, y, rx, ry], i) => (
          <ellipse key={i} cx={x + t * (10 + i * 3)} cy={y} rx={rx} ry={ry} fill="#2a3a6c" opacity={0.55} />
        ))}
      </g>
      {/* Herod's anger in the sky over the fortress */}
      <g transform={camTransform(cam, W)} style={{ mixBlendMode: "screen" }}>
        <circle cx={860} cy={930} r={900 * (0.4 + 0.6 * flare)} fill="url(#od-red)" opacity={0.6 * flare * pulse} />
      </g>

      {/* the far hills */}
      <g transform={camTransform(cam, 0.4)}>
        <path d="M-700 1100 C-400 1060 -100 1090 200 1070 C500 1050 700 1085 1000 1070 C1300 1055 1550 1090 1780 1075 L1780 1920 L-700 1920 Z" fill="#0d1834" />
        <path d="M-700 1100 C-400 1060 -100 1090 200 1070 C500 1050 700 1085 1000 1070 C1300 1055 1550 1090 1780 1075" stroke="#3a4f86" strokeOpacity={0.5} strokeWidth={2} fill="none" />
      </g>

      {/* the world: the Herodium, the valley, the road, Bethlehem */}
      <g transform={camTransform(cam, W)}>
        {/* the Herodium: the cone of earth and the round fortress on top */}
        <path d="M690 1110 L812 948 L908 948 L1030 1110 Z" fill="#111b3c" />
        <path d="M690 1110 L812 948 L846 948 L760 1110 Z" fill="#1f2d5a" opacity={0.8} />
        <rect x={806} y={906} width={108} height={44} fill="#16224a" />
        <rect x={806} y={906} width={40} height={44} fill="#24356a" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={808 + i * 12} y={899} width={7} height={8} fill="#16224a" />
        ))}
        <rect x={796} y={884} width={22} height={66} fill="#22325f" />
        <rect x={898} y={870} width={34} height={80} fill="#16224a" />
        {[818, 838, 858, 878, 896].map((x, i) => {
          const f = flicker(t, i * 1.9);
          const red = flare;
          return (
            <g key={i}>
              <circle cx={x} cy={926} r={16 + 10 * red} fill="url(#od-torch)" opacity={0.7 * f} />
              <circle cx={x} cy={926} r={2.6} fill={red > 0.5 ? "#ff8a5a" : "#ffd08a"} />
            </g>
          );
        })}

        {/* the valley and Bethlehem's ridge */}
        <path d="M-700 1240 C-300 1200 200 1190 520 1205 C760 1215 1000 1160 1780 1180 L1780 1920 L-700 1920 Z" fill="#0b142e" />
        <path
          d={`M-700 1920 L-700 ${ridgeY(-700)} ${Array.from({ length: 50 }, (_, i) => {
            const x = -700 + i * 50;
            return `L${x} ${ridgeY(x).toFixed(1)}`;
          }).join(" ")} L1780 ${ridgeY(1780)} L1780 1920 Z`}
          fill="url(#od-hill)"
        />
        {/* the road from the fortress to the town */}
        <path d={pathOf(ROAD)} stroke="#2a3a6a" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.85} />

        {/* the red ring: Bethlehem and all its district (Matthew 2:16) */}
        {ring > 0 ? (
          <g opacity={ring * ringFade}>
            <ellipse cx={360} cy={1310} rx={560 * ring} ry={190 * ring} fill="url(#od-ring)" opacity={beat} />
            <ellipse cx={360} cy={1310} rx={560 * ring} ry={190 * ring} fill="none" stroke="#ff4a3a" strokeWidth={3} strokeDasharray="18 12" opacity={0.85 * beat} />
          </g>
        ) : null}

        {/* the houses: moonlit on the left, lamps in the windows */}
        {HOUSES.map((h, i) => {
          const off = out(h.x);
          return (
            <g key={i}>
              <rect x={h.x} y={h.y - h.h} width={h.w} height={h.h} fill="#111a38" />
              <rect x={h.x} y={h.y - h.h} width={h.w * 0.3} height={h.h} fill="#24355f" opacity={0.7} />
              <rect x={h.x - 1} y={h.y - h.h - 3} width={h.w + 2} height={3} fill="#33477c" />
              {h.dome ? <path d={`M${h.x + h.w * 0.2} ${h.y - h.h} A${h.w * 0.3} ${h.w * 0.3} 0 0 1 ${h.x + h.w * 0.8} ${h.y - h.h} Z`} fill="#1a2650" /> : null}
              {h.win.map(([wx, wy], j) => {
                const f = flicker(t, i * 3.1 + j);
                const lit = (1 - off) * (0.55 + 0.45 * f);
                return (
                  <g key={j}>
                    <circle cx={wx + 3} cy={wy + 4} r={12} fill="#ffb553" opacity={0.18 * lit} />
                    <rect x={wx} y={wy} width={6} height={8} fill={off > 0.5 ? "#2a1416" : "#ffbe62"} opacity={off > 0.5 ? 0.9 : lit} />
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* the window of the warned house, and the dream's glints */}
        <g opacity={1 - clamp01((t - tLeft - 1.6) / 0.8)}>
          <circle cx={HOUSE[0]} cy={HOUSE[1] - 20} r={30 + 80 * warn} fill="url(#od-gold)" opacity={0.25 + 0.7 * warn} style={{ mixBlendMode: "screen" }} />
          <rect x={HOUSE[0] - 5} y={HOUSE[1] - 26} width={10} height={13} fill="#ffe19a" />
        </g>
        {sparkle > 0
          ? [
              [-50, -90, 0],
              [44, -70, 1.3],
              [-10, -130, 2.1],
              [70, -120, 0.7],
              [-80, -40, 2.8],
            ].map(([dx, dy, ph], i) => {
              const k = sparkle * Math.max(0, Math.sin(t * 3.4 + ph));
              const s = 6 + 10 * k;
              const x = HOUSE[0] + dx;
              const y = HOUSE[1] + dy - (t - tBut) * 6;
              return (
                <path
                  key={i}
                  d={`M${x} ${y - s} L${x + s * 0.22} ${y - s * 0.22} L${x + s} ${y} L${x + s * 0.22} ${y + s * 0.22} L${x} ${y + s} L${x - s * 0.22} ${y + s * 0.22} L${x - s} ${y} L${x - s * 0.22} ${y - s * 0.22} Z`}
                  fill="#ffe7a0"
                  opacity={k}
                />
              );
            })
          : null}

        {/* the torches coming down the road */}
        {march > 0
          ? Array.from({ length: 8 }, (_, i) => {
              const u = march * 1.05 - i * 0.045;
              if (u <= 0) return null;
              const [x, y] = road.at(Math.min(1, u));
              const f = flicker(t, i * 2.3);
              return (
                <g key={i} opacity={clamp01(u * 12)}>
                  <circle cx={x} cy={y - 8} r={24} fill="url(#od-torch)" opacity={0.75 * f} />
                  <circle cx={x} cy={y - 8} r={3.5} fill="#ffb070" />
                </g>
              );
            })
          : null}

        {/* the family's lantern and its trail toward Egypt */}
        {go > 0 ? (
          <>
            <polyline
              points={shown.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
              fill="none"
              stroke={TRAIL}
              strokeWidth={4}
              strokeDasharray="12 10"
              strokeLinecap="round"
              opacity={0.9}
            />
            <circle cx={fx - 17 * famScale} cy={fy - 31 * famScale} r={70 * famScale} fill="url(#od-gold)" opacity={0.55 * (0.85 + 0.15 * flicker(t, 4))} style={{ mixBlendMode: "screen" }} />
            <g transform={`translate(${fx} ${fy}) scale(${famScale})`}>
              <Family t={t} walking={clamp01(go * 20)} />
            </g>
          </>
        ) : null}
      </g>

      {/* near rocks and scrub, in the dark */}
      <g transform={camTransform(cam, 1.3)}>
        <path d="M640 1920 C700 1760 820 1700 1000 1690 C1200 1680 1500 1700 1780 1640 L1780 1920 Z" fill="#05080f" />
        <path d="M-700 1920 L-700 1800 C-500 1780 -380 1820 -300 1920 Z" fill="#05080f" />
        {[
          [760, 1730, 36],
          [880, 1700, 26],
          [1020, 1688, 40],
        ].map(([x, y, s], i) => (
          <ellipse key={i} cx={x} cy={y} rx={s} ry={s * 0.55} fill="#070b16" />
        ))}
      </g>
    </Stage>
  );
};

import React, { useMemo } from "react";
import { PinLabel, rng } from "../three/kit";
import { Cam2D, Stage, bezierWalker, camPoint, camTransform, clamp01, pathOf, ramp, shotTime, useStage } from "./stage";

// Luke 2:22-24, Leviticus 12:8. Forty days after the birth, the family walks the 9 km road up to
// Jerusalem; Herod's Temple stands gold in the morning sun. On "two birds" two turtledoves fly in
// past the lens and up to the Temple; on "lamb" the lamb they could not afford appears only as a
// dashed outline (the channel's dashed line = not there).

const T = (word?: string, fb = 0) => shotTime("temple", "b05", word, fb);

type Pt = [number, number];
const ROAD: Pt[] = [
  [60, 1990],
  [180, 1800],
  [520, 1720],
  [470, 1560],
  [420, 1420],
  [210, 1430],
  [260, 1300],
];
const road = bezierWalker(ROAD);

// the doves' flight: in past the lens from the right, then up to the Temple court
const DOVE: Pt[] = [
  [1150, 1420],
  [960, 1380],
  [820, 1260],
  [720, 1080],
  [650, 960],
  [600, 900],
  [560, 870],
];
const dovePath = bezierWalker(DOVE);

const ridge = (seed: number, y0: number, amp: number, step = 60) => {
  const r = rng(seed);
  const pts: string[] = [`M-700 1920`, `L-700 ${y0}`];
  let y = y0;
  for (let x = -700; x <= 1780; x += step) {
    y = y0 + (r() - 0.5) * amp + Math.sin(x / 310 + seed) * amp * 0.6;
    pts.push(`L${x} ${y.toFixed(1)}`);
  }
  pts.push("L1780 1920 Z");
  return pts.join(" ");
};

// Houses on the slopes of the city: [x, y, w, h], drawn back to front
const houses = (() => {
  const r = rng(21);
  const out: [number, number, number, number, number][] = [];
  for (let i = 0; i < 190; i++) {
    const x = -660 + r() * 2400;
    if (x > 215 && x < 885) continue; // the Temple Mount
    const centre = Math.abs(x - 550) / 1200;
    const y = 1035 + centre * 170 + r() * 150;
    out.push([x, y, 28 + r() * 46, 18 + r() * 26, r()]);
  }
  return out.sort((a, b) => a[1] - b[1]);
})();

const Dove: React.FC<{ t: number; seed: number }> = ({ t, seed }) => {
  // wingbeat: fast, easing into a glide as they near the Temple
  const flap = Math.sin(t * 2 * Math.PI * 5.2 + seed);
  const k = 0.25 + 0.75 * flap; // wing up (1) to down (-0.5)
  const wing = (dark: boolean) => (
    <path
      d="M-14 -6 C-2 -58 34 -92 74 -104 C52 -66 34 -34 22 -4 Z"
      fill={dark ? "#cfc7bb" : "#fbf7ef"}
      stroke="#ffd58a"
      strokeWidth={1.5}
      transform={`scale(1 ${dark ? k * 0.8 : k})`}
    />
  );
  return (
    <g>
      {wing(true)}
      <path d="M38 -2 L84 -14 L88 2 L84 14 L38 6 Z" fill="#e9e2d6" />
      <ellipse cx={0} cy={0} rx={48} ry={17} fill="#f6f1e8" stroke="#ffd58a" strokeWidth={1.5} />
      <circle cx={-46} cy={-8} r={13} fill="#f6f1e8" />
      <path d="M-58 -9 L-70 -5 L-58 -3 Z" fill="#c99a6a" />
      <circle cx={-50} cy={-11} r={2.2} fill="#2a1d12" />
      {wing(false)}
    </g>
  );
};

// A lamb in profile, one closed outline
const LAMB =
  "M-120 -10 C-140 -60 -90 -90 -50 -78 C-30 -110 30 -110 50 -80 C90 -96 130 -60 118 -18 C140 0 126 40 96 40 " +
  "L96 110 L80 110 L78 46 L-40 46 L-42 110 L-58 110 L-60 42 C-96 44 -122 24 -120 -10 Z " +
  "M-120 -30 C-150 -40 -184 -26 -186 4 C-188 30 -160 44 -132 32 M-176 -12 L-204 -24";

export const TempleShot: React.FC = () => {
  const { t, toFrac } = useStage();
  const tTemple = T("temple", 1.3);
  const tTheir = T("their", 3.61);
  const tLamb = T("lamb", 7.76);
  const cam: Cam2D = { fx: 560, fy: 960, z: 1 + 0.3 * ramp(t, 0, 9.6) };
  const r = useMemo(() => rng(5), []);
  const motes = useMemo(() => Array.from({ length: 26 }, () => [r() * 1300 - 100, 700 + r() * 1200, r()]), [r]);

  // the family on the road, from the foreground up to the city gate
  const walk = ramp(t, 0.3, tTheir - 0.1);
  const [wx, wy] = road.at(0.12 + 0.88 * walk);
  const wScale = 0.7 + 1.3 * clamp01((wy - 1300) / 600);

  // the doves
  const dove = (delay: number, dx: number, dy: number, seed: number) => {
    const u = ramp(t, tTheir - 0.15 + delay, tTheir + 3.9 + delay);
    if (u <= 0) return null;
    const [x, y] = dovePath.at(u);
    const s = 1.7 - 1.5 * u;
    const fade = 1 - clamp01((u - 0.9) / 0.1) * 0.6;
    return (
      <g transform={`translate(${x + dx * (1 - u)} ${y + dy * (1 - u) + Math.sin(t * 3 + seed) * 6}) scale(${s}) rotate(${-14 + 8 * Math.sin(t * 1.6 + seed)})`} opacity={fade}>
        <Dove t={t} seed={seed} />
      </g>
    );
  };

  const lamb = clamp01((t - tLamb + 0.1) / 0.55);
  const temple = camPoint(cam, 540, 770, 0.8);
  const templeF = toFrac(temple.x, temple.y);

  return (
    <Stage
      background="#2b3d63"
      overlay={<PinLabel x={templeF.x} y={templeF.y} text="The Temple" t={t} at={tTemple} until={tTheir} dy={-50} />}
    >
      <defs>
        <linearGradient id="tp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#253659" />
          <stop offset="0.32" stopColor="#7f6a88" />
          <stop offset="0.47" stopColor="#e9a575" />
          <stop offset="0.56" stopColor="#ffd796" />
          <stop offset="1" stopColor="#ffe2ad" />
        </linearGradient>
        <radialGradient id="tp-sun">
          <stop offset="0" stopColor="#fffbe8" stopOpacity="1" />
          <stop offset="0.08" stopColor="#fff0c4" stopOpacity="0.95" />
          <stop offset="0.3" stopColor="#ffc979" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tp-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c19a6c" />
          <stop offset="1" stopColor="#6b5139" />
        </linearGradient>
        <linearGradient id="tp-fore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a5c3c" />
          <stop offset="1" stopColor="#2c271a" />
        </linearGradient>
        <linearGradient id="tp-wall" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f2d7a4" />
          <stop offset="0.55" stopColor="#dcb985" />
          <stop offset="1" stopColor="#a9865e" />
        </linearGradient>
        <linearGradient id="tp-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffd9a0" stopOpacity="0.38" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="tp-glow">
          <stop offset="0" stopColor="#fff0c0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffe7a8" stopOpacity="0" />
        </radialGradient>
        <clipPath id="tp-lamb-wipe">
          <rect x={-220} y={-130} width={440 * lamb} height={260} />
        </clipPath>
      </defs>

      {/* sky and sun */}
      <rect x={-700} y={0} width={2500} height={1920} fill="url(#tp-sky)" />
      <g transform={camTransform(cam, 0.15)}>
        <circle cx={170} cy={840} r={950} fill="url(#tp-sun)" />
        {Array.from({ length: 9 }, (_, i) => {
          const a = -0.25 + i * 0.19 + 0.02 * Math.sin(t * 0.4 + i);
          const L = 2600;
          const w = 0.035 + 0.02 * ((i * 7) % 3);
          return (
            <path
              key={i}
              d={`M170 840 L${170 + Math.cos(a - w) * L} ${840 + Math.sin(a - w) * L} L${170 + Math.cos(a + w) * L} ${840 + Math.sin(a + w) * L} Z`}
              fill="#fff3d6"
              opacity={0.05 + 0.03 * Math.sin(t * 0.7 + i * 2)}
              style={{ mixBlendMode: "screen" }}
            />
          );
        })}
      </g>

      {/* the Mount of Olives behind, in haze */}
      <g transform={camTransform(cam, 0.35)}>
        <path d={ridge(4, 1000, 40, 70)} fill="#a98478" opacity={0.75} />
      </g>

      {/* the city on its hill, the Temple Mount and the Temple */}
      <g transform={camTransform(cam, 0.8)}>
        <path d="M-700 1190 C-300 1130 0 1090 240 1088 L860 1088 C1150 1100 1450 1140 1780 1200 L1780 1920 L-700 1920 Z" fill="url(#tp-hill)" />
        {houses.map(([x, y, w, h, k], i) => (
          <g key={i}>
            <rect x={x} y={y - h} width={w} height={h} fill={k > 0.5 ? "#d8b98c" : "#cfae80"} />
            <rect x={x + w * 0.62} y={y - h} width={w * 0.38} height={h} fill="#9d7b57" opacity={0.75} />
            <rect x={x - 1} y={y - h - 3} width={w + 2} height={3} fill="#efd7aa" />
            {k > 0.6 ? <rect x={x + w * 0.25} y={y - h * 0.6} width={5} height={8} fill="#5b4330" /> : null}
          </g>
        ))}
        {/* the Antonia fortress at the north-west corner */}
        <rect x={180} y={930} width={70} height={90} fill="#cfae7e" />
        {[180, 236].map((x) => (
          <rect key={x} x={x - 4} y={900} width={22} height={40} fill="#d9b987" />
        ))}
        {/* the platform's great retaining wall and the Royal Stoa along its top */}
        <rect x={230} y={1012} width={640} height={92} fill="url(#tp-wall)" />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={230} x2={870} y1={1024 + i * 12} y2={1024 + i * 12} stroke="#8d6e4b" strokeOpacity={0.25} strokeWidth={1.5} />
        ))}
        <rect x={226} y={994} width={648} height={18} fill="#e6c995" />
        {Array.from({ length: 36 }, (_, i) => (
          <rect key={i} x={234 + i * 18} y={998} width={5} height={14} fill="#9a7a55" opacity={0.6} />
        ))}
        {/* the courts and the sanctuary, its gold facade catching the sun */}
        <rect x={410} y={930} width={260} height={64} fill="#e8d0a2" />
        <rect x={410} y={930} width={260} height={6} fill="#f7e6c0" />
        <rect x={472} y={812} width={136} height={120} fill="#efdcb2" />
        <rect x={450} y={762} width={180} height={62} fill="#f6e5bd" />
        <rect x={450} y={762} width={180} height={5} fill="#fff4d6" />
        {Array.from({ length: 16 }, (_, i) => (
          <line key={i} x1={455 + i * 11.3} x2={455 + i * 11.3} y1={762} y2={752} stroke="#ffcf5a" strokeWidth={2} />
        ))}
        <rect x={512} y={830} width={56} height={102} fill="#d9a43c" />
        <rect x={520} y={842} width={40} height={90} fill="#6a431c" />
        <rect x={500} y={818} width={80} height={10} fill="#ffd36b" />
        <rect x={600} y={812} width={8} height={120} fill="#b8956a" opacity={0.6} />
        {/* a soft glow on the facade */}
        <ellipse cx={540} cy={840} rx={190} ry={140} fill="url(#tp-glow)" opacity={0.55 + 0.1 * Math.sin(t * 1.3)} style={{ mixBlendMode: "screen" }} />
        {/* the city wall with its towers */}
        <path d="M-700 1262 C-300 1236 0 1214 230 1206 L870 1206 C1150 1214 1450 1240 1780 1272 L1780 1300 C1450 1268 1150 1242 870 1234 L230 1234 C0 1242 -300 1264 -700 1290 Z" fill="#d1ae7e" />
        {[-560, -380, -200, 0, 140, 300, 940, 1120, 1300, 1480].map((x, i) => {
          const y = x < 230 ? 1206 + ((230 - x) / 930) * 56 : x > 870 ? 1206 + ((x - 870) / 910) * 66 : 1206;
          return <rect key={i} x={x - 16} y={y - 34} width={32} height={58} fill={i % 2 ? "#d8b685" : "#c9a676"} />;
        })}
        <rect x={-700} y={1060} width={2500} height={260} fill="url(#tp-haze)" />
      </g>

      {/* the near hills, the road up from Bethlehem, olive trees */}
      <g transform={camTransform(cam, 1.15)}>
        <path d="M-700 1420 C-300 1380 100 1330 320 1290 C560 1340 900 1400 1780 1440 L1780 1920 L-700 1920 Z" fill="url(#tp-fore)" />
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d={`M-700 ${1470 + i * 80} C-200 ${1430 + i * 80} 300 ${1400 + i * 86} 1780 ${1500 + i * 70}`}
            stroke="#7a6a45"
            strokeOpacity={0.35}
            strokeWidth={3}
            fill="none"
          />
        ))}
        <path d={pathOf(ROAD)} stroke="#e2c995" strokeOpacity={0.7} strokeWidth={16} strokeLinecap="round" fill="none" />
        <path d={pathOf(ROAD)} stroke="#f3e2bb" strokeOpacity={0.35} strokeWidth={5} strokeLinecap="round" fill="none" />
        {[
          [720, 1520, 70],
          [900, 1600, 90],
          [-80, 1560, 80],
          [1040, 1740, 110],
          [-20, 1760, 120],
          [820, 1820, 130],
        ].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(t * 0.9 + i) * 1.2})`}>
            <rect x={-4} y={-6} width={8} height={s * 0.5} fill="#3b2f1f" />
            <ellipse cx={0} cy={-s * 0.25} rx={s * 0.62} ry={s * 0.4} fill="#4e5a32" />
            <ellipse cx={-s * 0.15} cy={-s * 0.36} rx={s * 0.4} ry={s * 0.24} fill="#6f7c47" />
          </g>
        ))}
        {/* the family: Joseph, Mary with the baby */}
        <g transform={`translate(${wx} ${wy}) scale(${wScale})`} opacity={1 - clamp01((walk - 0.92) / 0.08)}>
          {[
            [-16, 0],
            [14, 4],
          ].map(([dx, dy], i) => {
            const bob = Math.abs(Math.sin(t * 6 + i)) * 2;
            return (
              <g key={i} transform={`translate(${dx} ${dy - bob})`}>
                <path d="M-9 0 L-6 -40 C-6 -48 6 -48 6 -40 L9 0 Z" fill={i ? "#3f5a8a" : "#5b3f2a"} />
                <circle cx={0} cy={-50} r={7} fill={i ? "#3f5a8a" : "#4a3322"} />
                {i ? <ellipse cx={-5} cy={-30} rx={6} ry={4} fill="#efe6d3" /> : <line x1={10} y1={-48} x2={14} y2={2} stroke="#3a2a1a" strokeWidth={3} />}
              </g>
            );
          })}
        </g>
        {/* the lamb they could not bring */}
        {lamb > 0 ? (
          <g transform="translate(700 1390) scale(0.95)" clipPath="url(#tp-lamb-wipe)" opacity={0.9}>
            <path d={LAMB} fill="none" stroke="#F5C736" strokeWidth={5} strokeDasharray="16 12" strokeLinecap="round" />
          </g>
        ) : null}
      </g>

      {/* dust motes in the sunlight */}
      {motes.map(([x, y, k], i) => (
        <circle
          key={i}
          cx={x + Math.sin(t * 0.5 + i) * 30 + t * 8}
          cy={y - t * (6 + k * 10)}
          r={1.5 + k * 2.5}
          fill="#fff2cf"
          opacity={0.25 + 0.25 * Math.sin(t * 2 + i)}
        />
      ))}

      {/* the two turtledoves, in past the lens */}
      <g transform={camTransform(cam, 1)}>
        {dove(0.25, -40, 60, 1.3)}
        {dove(0, 0, 0, 0)}
      </g>
    </Stage>
  );
};

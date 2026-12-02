import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { PinLabel, SHOT_LEAD_FRAMES, ease, flicker, lerp } from "../three/kit";
import { markOffset } from "../timeline";

// The Google Flow shots (Veo clips, 1080x1920, retimed to their shots by scripts/prep-flow.py, and
// one still). Every clip is muted, and every asset is scaled up 1.07x, which crops Veo's corner mark
// out (it sits 23-37 px from the bottom edge; the scale removes 63 px there). The house still had
// its corner sparkle painted out.
// 9:16: the clip fills the frame. 16:9: the clip stands in the middle, full height, over a blurred,
// darkened copy of itself.

const CLIP_W = 1080;
const CLIP_H = 1920;
const CROP = 1.07;
const at = (line: string, word: string, fb: number) => (SHOT_LEAD_FRAMES + markOffset(line, word, fb)) / 30;

type Map = (x: number, y: number) => { x: number; y: number }; // clip pixels -> screen fractions

const useFrameInfo = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  return { t: frame / fps, width, height, wide: width > height };
};

const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, transparent 55%, rgba(0,0,0,0.45) 100%)" }} />
);

// `box`: the picture's rows inside the clip (the flight clip came letterboxed). The picture is
// scaled to fill the frame, and never less than CROP.
// `scrim`: a dark gradient at the top, so the header stays crisp over a bright sky
const Scrim: React.FC<{ strong?: boolean }> = ({ strong }) => (
  <AbsoluteFill
    style={{ background: strong ? "linear-gradient(to bottom, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.55) 20%, rgba(0,0,0,0) 34%)" : "linear-gradient(to bottom, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0) 30%)" }}
  />
);
const FlowClip: React.FC<{ file: string; box?: [number, number]; scrim?: boolean | "strong"; overlay?: (t: number, map: Map) => React.ReactNode }> = ({
  file,
  box = [0, CLIP_H],
  scrim = false,
  overlay,
}) => {
  const { t, width, height, wide } = useFrameInfo();
  const src = staticFile(`flow/${file}`);
  // the picture (W x H on screen, left `x0`) and the clip placed so its box fills it
  const placed = (W: number, H: number, x0: number, style: React.CSSProperties = {}) => {
    const s = (W / CLIP_W) * Math.max(CROP, (CLIP_H / box[1]) * (H / W) * (CLIP_W / CLIP_H));
    const cy = box[0] + box[1] / 2;
    const map: Map = (x, y) => ({ x: (x0 + W / 2 + (x - CLIP_W / 2) * s) / width, y: (H / 2 + (y - cy) * s) / height });
    const el = (
      <OffthreadVideo
        src={src}
        muted
        volume={0}
        style={{ position: "absolute", width: CLIP_W * s, height: CLIP_H * s, left: W / 2 - (CLIP_W / 2) * s, top: H / 2 - cy * s, ...style }}
      />
    );
    return { el, map };
  };
  if (!wide) {
    const { el, map } = placed(width, height, 0);
    return (
      <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
        {el}
        <Vignette />
        {scrim ? <Scrim strong={scrim === "strong"} /> : null}
        {overlay ? overlay(t, map) : null}
      </AbsoluteFill>
    );
  }
  const colW = (height * CLIP_W) / CLIP_H;
  const col = placed(colW, height, (width - colW) / 2);
  const bg = placed(width, height, 0, { filter: "blur(38px) brightness(0.42) saturate(1.1)" });
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {bg.el}
      <div style={{ position: "absolute", left: (width - colW) / 2, top: 0, width: colW, height, overflow: "hidden", boxShadow: "0 0 80px 30px rgba(0,0,0,0.55)" }}>
        {col.el}
      </div>
      <Vignette />
      {scrim ? <Scrim strong={scrim === "strong"} /> : null}
      {overlay ? overlay(t, col.map) : null}
    </AbsoluteFill>
  );
};

// Where a point moves in a clip as its camera drifts: linear between two (time, x, y) samples
const track = (a: [number, number, number], b: [number, number, number], t: number): [number, number] => {
  const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
};

export const DuskFlow: React.FC = () => <FlowClip file="dusk.mp4" />;
export const ShepherdsFlow: React.FC = () => <FlowClip file="shepherds.mp4" scrim />;
export const FlightFlow: React.FC = () => <FlowClip file="flight.mp4" box={[152, 1618]} />;
export const PyramidsFlow: React.FC = () => <FlowClip file="pyramids.mp4" scrim />;

// Luke 2:22-24: Joseph and Mary come up to the Temple; two doves cross its upper facade (Veo:
// "Travelers approaching limestone..."). Played at 0.85x (baked into the file, motion-interpolated,
// so it stays smooth at 30 fps); a top scrim keeps the card and the AGE tag crisp over the bright sky.
export const TempleFlow: React.FC = () => <FlowClip file="temple.mp4" scrim />;

// Matthew 2:3-8: the Herodium at night (Veo: "Herodium fortress at night"), its own audio muted like
// every Flow clip. The summit fortress holds near clip (550, 535) as the camera climbs the walls;
// its pin hangs below it, clear of the card. The moon sits under the card's text: a stronger scrim.
export const HerodiumFlow: React.FC = () => (
  <FlowClip
    file="herodium.mp4"
    scrim="strong"
    overlay={(t, map) => {
      const p = map(550, 540);
      return <PinLabel x={p.x} y={p.y} text="The Herodium" t={t} at={at("b08", "herodium", 5.62)} until={9.3} dy={170} />;
    }}
  />
);

// Matthew 2:11: each gift labelled as it is named (positions tracked in the retimed clip)
const GIFTS: { text: string; word: string; fb: number; a: [number, number, number]; b: [number, number, number]; dx: number; dy: number }[] = [
  { text: "Gold", word: "gold", fb: 3.02, a: [3.0, 300, 1350], b: [9.4, 240, 1410], dx: 0, dy: -80 },
  { text: "Frankincense", word: "frankincense", fb: 3.88, a: [3.0, 600, 1170], b: [9.4, 600, 1170], dx: 0, dy: -70 },
  { text: "Myrrh", word: "myrrh", fb: 4.96, a: [3.0, 945, 1275], b: [9.4, 1005, 1275], dx: -90, dy: -90 },
];
export const GiftsFlow: React.FC = () => (
  <FlowClip
    file="gifts.mp4"
    overlay={(t, map) =>
      GIFTS.map((g) => {
        const [x, y] = track(g.a, g.b, t);
        const p = map(x, y);
        return <PinLabel key={g.text} x={p.x} y={p.y} text={g.text} t={t} at={at("b09", g.word, g.fb)} dx={g.dx} dy={g.dy} />;
      })
    }
  />
);

// ---------- The Bethlehem house (a still, 1536x2752) ----------
// Luke 2:7: the guest room upstairs is full; the baby is laid in the manger below, where the
// animals were kept. The camera starts on the guest room as "guest room" is said, then moves down
// to the manger for "manger".
const IMG_W = 1536;
const IMG_H = 2752;
const T_FULL = at("b03", "lukes", 1.5);
const T_MANGER = at("b03", "house", 6.8);
type View = { cx: number; cy: number; z: number };
const key = (t: number, frames: [number, View][]): View => {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1] = frames[i];
    const [t0, v0] = frames[i - 1];
    if (t <= t1) {
      const k = ease((t - t0) / (t1 - t0));
      return { cx: lerp(v0.cx, v1.cx, k), cy: lerp(v0.cy, v1.cy, k), z: lerp(v0.z, v1.z, k) };
    }
  }
  return frames[frames.length - 1][1];
};
const houseView = (t: number, wide: boolean): View =>
  wide
    ? key(t, [
        [0, { cx: 768, cy: 1380, z: 1.07 }],
        [T_FULL + 1.6, { cx: 768, cy: 1400, z: 1.12 }],
        [T_MANGER - 0.1, { cx: 768, cy: 2110, z: 1.12 }],
        [11, { cx: 766, cy: 2140, z: 1.2 }],
      ])
    : key(t, [
        [0, { cx: 768, cy: 1560, z: 1.07 }],
        [T_FULL + 0.4, { cx: 768, cy: 1440, z: 1.3 }],
        [T_FULL + 1.8, { cx: 768, cy: 1430, z: 1.34 }],
        [T_MANGER - 0.1, { cx: 765, cy: 2120, z: 1.5 }],
        [11, { cx: 765, cy: 2140, z: 1.6 }],
      ]);
// The lamps in the picture, flickering gently
const LAMPS: [number, number, number][] = [
  [712, 1272, 150],
  [224, 1428, 110],
  [372, 1640, 110],
  [1312, 1680, 110],
  [532, 1852, 130],
  [760, 2150, 260],
];

export const HouseFlow: React.FC = () => {
  const { t, width, height, wide } = useFrameInfo();
  const cover = Math.max(width / IMG_W, height / IMG_H);
  const v = houseView(t, wide);
  const s = cover * v.z;
  // keep the picture covering the frame
  const cx = Math.min(IMG_W - width / (2 * s), Math.max(width / (2 * s), v.cx));
  const cy = Math.min(IMG_H - height / (2 * s), Math.max(height / (2 * s), v.cy));
  const map = (x: number, y: number) => ({ x: (width / 2 + (x - cx) * s) / width, y: (height / 2 + (y - cy) * s) / height });
  const room = map(770, 1370);
  const manger = map(760, 2110);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <Img
        src={staticFile("flow/house.jpg")}
        style={{ position: "absolute", width: IMG_W * s, height: IMG_H * s, left: width / 2 - cx * s, top: height / 2 - cy * s }}
      />
      {LAMPS.map(([x, y, r], i) => {
        const p = map(x, y);
        const size = r * s * 2;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x * width - size / 2,
              top: p.y * height - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,190,110,0.55) 0%, rgba(255,150,70,0.18) 40%, rgba(255,140,60,0) 70%)",
              mixBlendMode: "screen",
              opacity: 0.35 + 0.9 * (flicker(t, i * 1.7) - 0.82),
            }}
          />
        );
      })}
      <Vignette />
      {/* the camera pans down to the manger, carrying the guest room up: its label fades before
          the pill could rise above 26% of the frame, into the header */}
      <div style={{ opacity: Math.min(1, Math.max(0, (room.y - 0.31) / 0.035)) }}>
        <PinLabel x={room.x} y={room.y} text="Guest room · full" t={t} at={T_FULL} dy={-50} />
      </div>
      <PinLabel x={manger.x} y={manger.y} text="The manger" t={t} at={T_MANGER} dy={-80} />
    </AbsoluteFill>
  );
};

import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, into } from "../ease";
import { SCORE } from "../timeline";
import { info, Move, Plate } from "./Plate";
import { Rain } from "./Rain";

type P = [number, number, number];
const city = info("city_back") as {
  dial?: P;
  bus?: P;
  lanes?: Record<string, P[]>;
};
const dial: P = city.dial ?? [0.44, 0.41, 240];
const busAt: P = city.bus ?? [0.88, 0.71, 116];

/** A point on the bridge, 0 = near end, 1 = the tower's end. */
const onLane = (lane: string, u: number): P => {
  const pts = city.lanes?.[lane] ?? [busAt, busAt];
  const f = Math.min(Math.max(u, 0), 0.9999) * (pts.length - 1);
  const i = Math.floor(f);
  // straight lines in space are straight in 1/distance on the picture
  const [a, b] = [pts[i], pts[i + 1]];
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * (f - i)) as P;
};

const Bus: React.FC<{ u: number }> = ({ u }) => {
  const box = info("city_bus") as {
    left?: number;
    top?: number;
    width?: number;
    height?: number;
  };
  const [x, y, d] = onLane("31.5", u);
  const ox = (busAt[0] - (box.left ?? 0)) / (box.width ?? 1);
  const oy = (busAt[1] - (box.top ?? 0)) / (box.height ?? 1);
  return (
    <Plate
      name="city_bus"
      style={{
        transformOrigin: `${ox * 100}% ${oy * 100}%`,
        translate: `${(x - busAt[0]) * 1080}px ${(y - busAt[1]) * 1920}px`,
        scale: String(busAt[2] / d),
      }}
    />
  );
};

/** A car, as you see it at night: two lamps. */
const Lamps: React.FC<{ lane: string; u: number; color: string }> = ({
  lane,
  u,
  color,
}) => {
  if (u <= 0.02 || u >= 0.98) {
    return null;
  }
  const [x, y, d] = onLane(lane, u);
  const metre = (54 / 24 / d) * 1080;
  return (
    <>
      {[-0.7, 0.7].map((s) => (
        <div
          key={s}
          style={{
            position: "absolute",
            left: x * 1080 + s * metre,
            top: y * 1920 - 0.8 * metre,
            width: 0,
            height: 0,
            boxShadow: `0 0 ${metre * 0.55}px ${metre * 0.26}px ${color}`,
          }}
        />
      ))}
    </>
  );
};

const LAYER: React.CSSProperties = { position: "absolute", inset: 0 };

export const City: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const t = frame / fps;
  const len = SCORE.shots.city[1] - SCORE.shots.city[0];
  const drift = interpolate(frame, [0, n], [0, 1], clamp);
  // the last second dives into the clock
  const dive = interpolate(t, [len - 1.25, len], [0, 1], into);
  // until then a steady push along the bridge, bringing the tower to the middle
  const pan = Math.min(1, drift * 0.55 + dive);
  const zoom = 1.0 * Math.pow(1.26, drift) * Math.pow(9, dive);
  const about: [number, number] = [dial[0], dial[1]];
  const centre = {
    x: (0.5 - dial[0]) * 1080 * pan,
    y: (0.46 - dial[1]) * 1920 * dive,
  };
  const near = Math.pow(1.12, drift);
  return (
    <AbsoluteFill style={{ backgroundColor: "#03060d" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="river" x="-10%" y="-60%" width="120%" height="220%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.006 0.045"
            numOctaves={2}
            seed={4}
            result="n"
          />
          <feOffset in="n" dx={-120 + t * 16} dy={-60 + t * 22} result="m" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="m"
            scale={26}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <Move
        scale={1.12 * Math.pow(1.08, drift) * Math.pow(1.6, dive)}
        about={about}
        x={centre.x - t * 5}
        y={centre.y - 130}
      >
        <Plate name="sky" />
      </Move>
      <Move scale={zoom} about={about} {...centre}>
        <Plate name="city_back" style={{ clipPath: "inset(0 0 25% 0)" }} />
        <div style={{ ...LAYER, clipPath: "inset(75% 0 0 0)" }}>
          <div style={{ ...LAYER, filter: "url(#river)" }}>
            <Plate name="city_back" style={{ clipPath: "inset(74% 0 0 0)" }} />
          </div>
        </div>
        <Move scale={near} about={[0.72, 0.665]}>
          <Plate name="city_road" />
          <Lamps
            lane="46.5"
            u={0.95 - t * 0.075}
            color="rgba(255,240,214,0.95)"
          />
          <Lamps
            lane="46.5"
            u={1.22 - t * 0.075}
            color="rgba(255,240,214,0.95)"
          />
          <Lamps
            lane="41.5"
            u={0.78 - t * 0.09}
            color="rgba(255,240,214,0.95)"
          />
          <Lamps
            lane="41.5"
            u={1.12 - t * 0.09}
            color="rgba(255,240,214,0.95)"
          />
          <Lamps lane="36.5" u={0.62 + t * 0.07} color="rgba(255,34,16,0.9)" />
          <Bus u={0.36 + t * 0.052} />
          <Plate name="city_rail" />
        </Move>
      </Move>
      <Rain strength={1 - dive} />
      {/* through the glass */}
      <AbsoluteFill
        style={{
          backgroundColor: "#ffe6bd",
          opacity: interpolate(t, [len - 0.22, len], [0, 0.95], clamp),
        }}
      />
    </AbsoluteFill>
  );
};

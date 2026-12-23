import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { cameraAt, speedAt } from "./camera";
import { CLOCK_START, FPS } from "./timeline";
import place from "../../place.config.json";

const ORANGE = "#ff6b35";
const FONT = "IBM Plex Mono";
const MARGIN = 44;

const pad = (n: number, w = 2) => String(Math.floor(n)).padStart(w, "0");
const dms = (v: number, pos: string, neg: string) => {
  const a = Math.abs(v);
  const m = (a % 1) * 60;
  return `${Math.floor(a)}°${pad(m)}'${((m % 1) * 60).toFixed(1).padStart(4, "0")}"${v >= 0 ? pos : neg}`;
};

const Corner: React.FC<{ x: "left" | "right"; y: "top" | "bottom" }> = ({ x, y }) => (
  <div
    style={{
      position: "absolute",
      [x]: 26,
      [y]: 26,
      width: 20,
      height: 20,
      [x === "left" ? "borderLeft" : "borderRight"]: "1.5px solid rgba(255,255,255,.55)",
      [y === "top" ? "borderTop" : "borderBottom"]: "1.5px solid rgba(255,255,255,.55)",
    }}
  />
);

/** Small readout at the edges. Position, altitude and speed come from the real camera. */
export const Hud: React.FC = () => {
  const frame = useCurrentFrame();
  const { position } = cameraAt(frame);
  const lat = place.origin.lat - position.z / 111050;
  const lon = place.origin.lon + position.x / (111320 * Math.cos((place.origin.lat * Math.PI) / 180));
  const clock = CLOCK_START + frame / FPS;
  return (
    <AbsoluteFill
      style={{
        fontFamily: FONT,
        color: "rgba(255,255,255,.92)",
        fontSize: 19,
        lineHeight: 1.45,
        letterSpacing: 0.4,
        fontVariantNumeric: "tabular-nums",
        textShadow: "0 0 10px rgba(0,0,0,.75)",
        opacity: interpolate(frame, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
      }}
    >
      <Corner x="left" y="top" />
      <Corner x="right" y="top" />
      <Corner x="left" y="bottom" />
      <Corner x="right" y="bottom" />
      <div style={{ position: "absolute", left: MARGIN, top: MARGIN }}>
        <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: 1.5, lineHeight: 1.1 }}>{place.place.toUpperCase()}</div>
        <div style={{ color: ORANGE, fontWeight: 500, marginTop: 6 }}>{place.city.toUpperCase()} / DESCENDING</div>
      </div>
      <div style={{ position: "absolute", right: MARGIN, top: MARGIN, textAlign: "right" }}>
        <div style={{ fontSize: 30, fontWeight: 500, lineHeight: 1.15 }}>
          {pad(clock / 3600)}:{pad((clock / 60) % 60)}:{pad(clock % 60)}
          <span style={{ fontSize: 17, opacity: 0.7, marginLeft: 8 }}>{place.timezone}</span>
        </div>
        <div style={{ marginTop: 6, opacity: 0.85 }}>{dms(lat, "N", "S")}</div>
        <div style={{ opacity: 0.85 }}>{dms(lon, "E", "W")}</div>
        <div style={{ opacity: 0.85 }}>ALT {pad(position.y, 4)} M</div>
        <div style={{ opacity: 0.85 }}>SPD {pad(speedAt(frame), 4)} KM/H</div>
      </div>
    </AbsoluteFill>
  );
};

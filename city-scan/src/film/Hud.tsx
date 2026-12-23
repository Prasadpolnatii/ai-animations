import { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { PerspectiveCamera, Vector3 } from "three";
import { aimCamera, cameraAt } from "./camera";
import { TARGET } from "./target";
import { clamp01, CLOCK_START, FPS, HEIGHT, scanRadius, SCAN, smooth, WIDTH } from "./timeline";
import place from "../../place.config.json";

const ORANGE = "#ff5f35";
const WHITE = "rgba(255,255,255,.94)";
const DIM = "rgba(255,255,255,.58)";
const EDGE = 54;
const GLYPHS = "#%&/=+*<>?$01";

const pad = (n: number, w = 2) => String(Math.max(0, Math.floor(n))).padStart(w, "0");
const dms = (v: number, pos: string, neg: string) => {
  const a = Math.abs(v);
  const m = (a % 1) * 60;
  return `${Math.floor(a)}°${pad(m)}'${((m % 1) * 60).toFixed(1).padStart(4, "0")}"${v >= 0 ? pos : neg}`;
};
const current = <T,>(list: [number, T][], t: number) => list.reduce((c, [at, v]) => (t >= at ? v : c), list[0][1]);

const TITLES: [number, [string, string]][] = [
  [0, ["MIDTOWN", "16,104 BUILDINGS, REAL MAP DATA"]],
  [4.2, ["FIFTH AVENUE", "HEADING NORTH"]],
  [9.3, ["34TH STREET", "CLIMBING"]],
  [11.1, ["MIDTOWN", "SWEEPING EVERY WINDOW"]],
  [15.3, ["MIDTOWN", "GRID SHUTDOWN"]],
  [17.3, ["EMPIRE STATE", "ONE LIGHT LEFT"]],
  [18.72, ["SUBJECT FOUND", "64TH FLOOR, SOUTH FACE"]],
];

/** Scan start, clear time. */
const AREAS: [string, number, number][] = [
  ["MADISON SQ", 3.9, 5.7],
  ["FIFTH AVE", 5.7, 9.4],
  ["HERALD SQ", 11.1, 14.5],
  ["EMPIRE STATE", 14.9, 18.72],
];

type Line = { from: number; to: number; words: string; hot: string };
const LINES: Line[] = [
  { from: 1.7, to: 4.1, words: "This is Midtown.", hot: "Midtown." },
  { from: 5.2, to: 9.0, words: "Eight million people. One is missing.", hot: "missing." },
  { from: 11.3, to: 14.3, words: "Sweep every window.", hot: "every" },
  { from: 15.0, to: 16.7, words: "Kill the lights.", hot: "lights." },
  { from: 17.5, to: 19.8, words: "There. Still awake.", hot: "awake." },
];

const appear = (t: number, a: number, b: number, fade = 0.18) => clamp01((t - a) / fade) * clamp01((b - t) / fade);

const Radio: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const index = LINES.findIndex((l) => t >= l.from && t < l.to);
  if (index < 0) return null;
  const l = LINES[index];
  const typed = Math.min(l.words.length, Math.floor((t - l.from - 0.15) * 19));
  const talking = typed < l.words.length;
  const hotAt = l.words.indexOf(l.hot);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        translate: "-50% 0",
        bottom: 92,
        height: 68,
        width: l.words.length * 21.2 + 176,
        display: "flex",
        alignItems: "center",
        gap: 20,
        padding: "0 22px",
        background: "linear-gradient(90deg, rgba(6,6,9,.78), rgba(6,6,9,.6))",
        borderLeft: `2px solid ${ORANGE}`,
        opacity: appear(t, l.from, l.to),
      }}
    >
      <div style={{ fontSize: 15, lineHeight: 1.35, color: DIM, width: 34 }}>
        <span style={{ color: Math.floor(frame / 8) % 2 ? ORANGE : DIM }}>● RX</span>
        <br />0{index + 1}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 3, height: 36, width: 60 }}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} style={{ width: 2.4, height: talking ? 5 + 28 * random(`w${i}-${Math.floor(frame / 2)}`) * Math.sin(((i + 1) / 13) * Math.PI) : 3, background: ORANGE }} />
        ))}
      </div>
      <div style={{ fontSize: 34, fontWeight: 500, whiteSpace: "pre", color: WHITE }}>
        {[...l.words].slice(0, Math.max(0, typed)).map((c, i) => {
          const fresh = talking && i >= typed - 2 && c !== " ";
          return (
            <span key={i} style={{ color: i >= hotAt && i < hotAt + l.hot.length ? ORANGE : WHITE }}>
              {fresh ? GLYPHS[Math.floor(random(`g${i}-${frame}`) * GLYPHS.length)] : c}
            </span>
          );
        })}
        <span style={{ display: "inline-block", width: 15, height: 32, marginLeft: 4, verticalAlign: -5, background: ORANGE, opacity: talking || Math.floor(frame / 8) % 2 ? 1 : 0 }} />
      </div>
    </div>
  );
};

const Compass: React.FC<{ deg: number }> = ({ deg }) => (
  <div style={{ position: "absolute", left: "50%", top: EDGE - 4, width: 520, height: 58, translate: "-50% 0", maskImage: "linear-gradient(90deg, transparent, #000 25%, #000 75%, transparent)" }}>
    {Array.from({ length: 41 }, (_, i) => {
      const tick = Math.round(deg / 5) * 5 + (i - 20) * 5;
      const major = tick % 30 === 0;
      return <div key={i} style={{ position: "absolute", left: 260 + (tick - deg) * 3.6, top: 0, width: 1.5, height: major ? 15 : 8, background: "white", opacity: major ? 0.75 : 0.4 }} />;
    })}
    <div style={{ position: "absolute", left: 255, top: 17, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderBottom: `7px solid ${ORANGE}` }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 27, textAlign: "center", fontSize: 18 }}>{pad(((deg % 360) + 360) % 360, 3)}°</div>
  </div>
);

const Corner: React.FC<{ x: "left" | "right"; y: "top" | "bottom"; color: string }> = ({ x, y, color }) => (
  <div
    style={{
      position: "absolute",
      [x]: 32,
      [y]: 32,
      width: 34,
      height: 34,
      [x === "left" ? "borderLeft" : "borderRight"]: `2px solid ${color}`,
      [y === "top" ? "borderTop" : "borderBottom"]: `2px solid ${color}`,
    }}
  />
);

const projectorAt = (t: number) => {
  const camera = new PerspectiveCamera();
  aimCamera(camera, t);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  return (p: Vector3) => {
    const v = p.clone().project(camera);
    return { x: ((v.x + 1) / 2) * WIDTH, y: ((1 - v.y) / 2) * HEIGHT };
  };
};

/** Points the radar has checked. Chosen so that no label covers another one or the overlay. */
const TAGS = (() => {
  const project = projectorAt(13);
  const tags: { p: Vector3; r: number; id: number; x: number; y: number }[] = [];
  for (let i = 0; i < 160 && tags.length < 15; i++) {
    const a = random(`ta${i}`) * Math.PI * 2;
    const r = 110 + 520 * Math.sqrt(random(`tr${i}`));
    const p = new Vector3(Math.cos(a) * r, 40 + 70 * random(`th${i}`), Math.sin(a) * r);
    const { x, y } = project(p);
    const free = x > 440 && x < WIDTH - 420 && y > 130 && y < HEIGHT - 230 && Math.hypot(x - WIDTH / 2, y - HEIGHT / 2) > 130;
    if (free && tags.every((o) => Math.abs(o.x - x) > 215 || Math.abs(o.y - y) > 62)) tags.push({ p, r, id: 1000 + Math.floor(random(`ti${i}`) * 8999), x, y });
  }
  return tags;
})();

/** Small readout at the edges. Position, altitude, heading and speed come from the real camera. */
export const Hud: React.FC<{ buildings: number }> = ({ buildings }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const { position, target, speed } = cameraAt(t);
  const project = useMemo(() => projectorAt(t), [t]);
  const lat = place.origin.lat - position.z / 111050;
  const lon = place.origin.lon + position.x / (111320 * Math.cos((place.origin.lat * Math.PI) / 180));
  const clock = CLOCK_START + t;
  const [title, status] = current(TITLES, t);
  const since = t - TITLES.filter(([at]) => t >= at).slice(-1)[0][0];
  const deg = (Math.atan2(target.x - position.x, position.z - target.z) * 180) / Math.PI;
  const found = t >= 18.72;
  const frameColor = found ? ORANGE : "rgba(255,255,255,.6)";
  const decode = (s: string) => [...s].map((c, i) => (c !== " " && since * 34 < i + 3 ? GLYPHS[Math.floor(random(`d${i}-${frame}`) * GLYPHS.length)] : c)).join("");

  const counters: [number, number, string, string][] = [
    [0.9, 4.2, "BUILDINGS", pad(buildings * smooth(0.9, 3.9, t), 5)],
    [4.5, 9.3, "FACES CHECKED", pad(431 * clamp01((t - 4.9) / 4.1), 5)],
    [SCAN[0], 15.0, "WINDOWS CHECKED", pad(214370 * smooth(SCAN[0], SCAN[1] - 0.2, t), 6)],
    [15.3, 21, "LIGHTS ON", t > 17.48 ? "000001" : pad(1 + 86209 * Math.pow(1 - clamp01((t - 15.35) / 2.1), 1.6), 6)],
  ];
  const counter = counters.find(([a, b]) => t >= a && t < b);

  return (
    <AbsoluteFill
      style={{
        fontFamily: "IBM Plex Mono",
        color: WHITE,
        fontSize: 20,
        lineHeight: 1.42,
        fontVariantNumeric: "tabular-nums",
        textShadow: "0 0 12px rgba(0,0,0,.8)",
      }}
    >
      {t >= SCAN[0] && t < 15.2
        ? TAGS.map(({ p, r, id }) => {
            const age = scanRadius(t) - r;
            const s = project(p);
            if (age < 0) return null;
            return (
              <div key={id} style={{ position: "absolute", left: s.x, top: s.y, fontSize: 18, fontWeight: 500, lineHeight: 1.2, opacity: clamp01(age / 60) * clamp01((15.2 - t) / 0.4) * 0.9 }}>
                <div style={{ position: "absolute", left: -9, top: -9, width: 18, height: 18, border: "2px solid white" }} />
                <div style={{ position: "absolute", left: 17, top: -14, padding: "2px 7px", whiteSpace: "nowrap", background: "rgba(6,6,9,.62)" }}>
                  {id}
                  {age > 260 ? <span style={{ color: ORANGE }}> NO MATCH</span> : null}
                </div>
              </div>
            );
          })
        : null}

      <div style={{ opacity: smooth(1.35, 1.75, t) }}>
        {/* Darker corners, so the readout stays readable over bright streets */}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(620px 300px at 0 0, rgba(4,4,7,.62), transparent), radial-gradient(620px 380px at 100% 0, rgba(4,4,7,.62), transparent), radial-gradient(620px 330px at 0 100%, rgba(4,4,7,.66), transparent), radial-gradient(520px 260px at 100% 100%, rgba(4,4,7,.62), transparent)",
          }}
        />
        <Corner x="left" y="top" color={frameColor} />
        <Corner x="right" y="top" color={frameColor} />
        <Corner x="left" y="bottom" color={frameColor} />
        <Corner x="right" y="bottom" color={frameColor} />
        <Compass deg={deg} />

        <div style={{ position: "absolute", left: EDGE, top: EDGE - 8 }}>
          <div style={{ fontSize: 42, fontWeight: 600, letterSpacing: 0.5, lineHeight: 1.12 }}>{decode(title)}</div>
          <div style={{ color: ORANGE, fontWeight: 500, marginTop: 6 }}>{status}</div>
        </div>

        <div style={{ position: "absolute", right: EDGE, top: EDGE - 8, textAlign: "right" }}>
          <div style={{ fontSize: 36, fontWeight: 500, lineHeight: 1.12 }}>
            {pad(clock / 3600)}:{pad((clock / 60) % 60)}:{pad(clock % 60)}
            <span style={{ fontSize: 18, color: DIM, marginLeft: 10 }}>{place.timezone}</span>
          </div>
          <div style={{ marginTop: 6, color: "rgba(255,255,255,.82)" }}>
            {dms(lat, "N", "S")}
            <br />
            {dms(lon, "E", "W")}
            <br />
            ALT {position.y < 100 ? position.y.toFixed(1).padStart(5, "0") : pad(position.y, 4)} M
            <br />
            SPD {pad(speed * 3.6, 4)} KM/H
            <br />
            FR {pad(frame, 6)}
          </div>
        </div>

        <div style={{ position: "absolute", left: EDGE, bottom: EDGE - 4, width: 330, fontSize: 19 }}>
          <div style={{ color: DIM, borderBottom: "1px solid rgba(255,255,255,.22)", paddingBottom: 5, marginBottom: 6 }}>SEARCH AREAS</div>
          {AREAS.map(([name, start, end], i) => {
            const active = t >= start && t < end;
            const match = i === AREAS.length - 1 && t >= end;
            const label = match ? "MATCH" : t >= end ? "CLEAR" : active ? `SCAN${".".repeat(Math.floor(frame / 6) % 4)}` : "WAIT";
            return (
              <div key={name} style={{ display: "flex", color: active || match ? ORANGE : t >= end ? DIM : WHITE, fontWeight: active || match ? 600 : 400 }}>
                <span style={{ width: 16, borderLeft: active || match ? `5px solid ${ORANGE}` : "5px solid transparent" }} />
                <span style={{ width: 200 }}>{name}</span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>

        {counter ? (
          <div style={{ position: "absolute", right: EDGE, bottom: EDGE - 4, textAlign: "right" }}>
            <div style={{ color: DIM, fontSize: 19 }}>{counter[2]}</div>
            <div style={{ fontSize: 38, fontWeight: 500, lineHeight: 1.1, color: found ? ORANGE : WHITE }}>{counter[3]}</div>
          </div>
        ) : null}
      </div>

      {found ? <Lock t={t} project={project} /> : null}
      <Radio t={t} frame={frame} />

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, textAlign: "center", fontSize: 19, color: "rgba(255,255,255,.85)", opacity: smooth(18.9, 19.2, t) }}>
        Map data © OpenStreetMap contributors
      </div>
    </AbsoluteFill>
  );
};

/** The bracket that locks on to the person behind the window. */
const Lock: React.FC<{ t: number; project: ReturnType<typeof projectorAt> }> = ({ t, project }) => {
  const matrixPoint = (x: number, y: number) => {
    const n = new Vector3(-0.487, 0, 0.873);
    return TARGET.clone().add(new Vector3(n.z * x, y, -n.x * x)).addScaledVector(n, -1.55);
  };
  const a = project(matrixPoint(-0.76, 0.2));
  const b = project(matrixPoint(0.1, -0.78));
  const grow = 1 + 0.5 * (1 - smooth(18.72, 18.98, t));
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  const w = Math.abs(b.x - a.x) * grow;
  const h = Math.abs(b.y - a.y) * grow;
  const arm = 34;
  const line = `3px solid ${ORANGE}`;
  return (
    <div style={{ position: "absolute", left: cx - w / 2, top: cy - h / 2, width: w, height: h, opacity: smooth(18.72, 18.82, t) }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: arm, height: arm, borderLeft: line, borderTop: line }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: arm, height: arm, borderRight: line, borderTop: line }} />
      <div style={{ position: "absolute", left: 0, bottom: 0, width: arm, height: arm, borderLeft: line, borderBottom: line }} />
      <div style={{ position: "absolute", right: 0, bottom: 0, width: arm, height: arm, borderRight: line, borderBottom: line }} />
      <div style={{ position: "absolute", right: "100%", marginRight: 18, top: 0, padding: "8px 16px", background: "rgba(6,6,9,.72)", textAlign: "right", whiteSpace: "nowrap", fontSize: 22, lineHeight: 1.25, opacity: smooth(18.95, 19.1, t) }}>
        MISSING PERSON
        <div style={{ color: ORANGE, fontWeight: 600, fontSize: 28 }}>MATCH {(91 + 7.6 * smooth(18.95, 19.4, t)).toFixed(1)}%</div>
      </div>
    </div>
  );
};

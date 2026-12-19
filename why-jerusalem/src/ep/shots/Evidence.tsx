import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile } from "remotion";
import { colors, fonts } from "../../theme";
import { Cue, TypeCues, useShot, useT } from "../shot";
import { prog } from "../time";

type Kind3D = "pilate" | "warning" | "ossuary";
type KindPlan = "boat" | "heel" | "synagogue";

// ---------- procedural stone textures (deterministic) ----------
const stoneCanvas = (w: number, h: number, seed: string, tone = [214, 200, 170]) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = `rgb(${tone.join(",")})`;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    const x = random(`${seed}x${i}`) * w, y = random(`${seed}y${i}`) * h, r = random(`${seed}r${i}`) * 2.4 + 0.3;
    const d = (random(`${seed}d${i}`) - 0.5) * 60;
    g.fillStyle = `rgba(${tone[0] + d},${tone[1] + d},${tone[2] + d},0.5)`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 14; i++) {
    g.strokeStyle = `rgba(90,75,55,${0.12 + random(`${seed}c${i}`) * 0.15})`;
    g.lineWidth = 1 + random(`${seed}cw${i}`) * 1.5;
    g.beginPath();
    let x = random(`${seed}cx${i}`) * w, y = random(`${seed}cy${i}`) * h;
    g.moveTo(x, y);
    for (let k = 0; k < 8; k++) {
      x += (random(`${seed}${i}k${k}x`) - 0.5) * 90;
      y += (random(`${seed}${i}k${k}y`) - 0.5) * 90;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return { c, g };
};

const carve = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, font: string) => {
  g.font = `bold ${size}px ${font}`;
  g.textBaseline = "alphabetic";
  g.fillStyle = "rgba(255,248,230,0.55)";
  g.fillText(text, x + 2, y + 2);
  g.fillStyle = "rgba(60,46,30,0.88)";
  g.fillText(text, x, y);
};

const faceTexture = (kind: Kind3D) => {
  if (kind === "pilate") {
    const { c, g } = stoneCanvas(1024, 820, "pil");
    // The stone's left side is broken away: only the right part of each line survives.
    const lines = [["S TIBERIEVM", 330], ["[PON]TIVS PILATVS", 470], ["[PRAEF]ECTVS IVDA[EA]E", 610], ["[...]E[...]", 740]] as const;
    lines.forEach(([s, y]) => carve(g, s.replace(/\[[^\]]*\]/g, ""), 1000 - g.measureText(s.replace(/\[[^\]]*\]/g, "")).width - 40 - (s === "S TIBERIEVM" ? 120 : 0), y, 96, "FreeSerif"));
    // Broken edge: the left part of the slab was cut away when it was reused.
    g.strokeStyle = "rgba(60,46,30,0.55)";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(210, 0); g.lineTo(150, 240); g.lineTo(240, 500); g.lineTo(120, 820);
    g.stroke();
    g.fillStyle = "rgba(120,100,75,0.35)";
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(210, 0); g.lineTo(150, 240); g.lineTo(240, 500); g.lineTo(120, 820); g.lineTo(0, 820);
    g.fill();
    return c;
  }
  if (kind === "warning") {
    const { c, g } = stoneCanvas(820, 1100, "warn", [222, 212, 188]);
    const L = ["ΜΗΘΕΝΑ ΑΛΛΟΓΕΝΗ ΕΙΣΠΟ", "ΡΕΥΕΣΘΑΙ ΕΝΤΟΣ ΤΟΥ ΠΕ", "ΡΙ ΤΟ ΙΕΡΟΝ ΤΡΥΦΑΚΤΟΥ ΚΑΙ", "ΠΕΡΙΒΟΛΟΥ ΟΣ Δ ΑΝ ΛΗ", "ΦΘΗ ΕΑΥΤΩΙ ΑΙΤΙΟΣ ΕΣ", "ΤΑΙ ΔΙΑ ΤΟ ΕΞΑΚΟΛΟΥ", "ΘΕΙΝ ΘΑΝΑΤΟΝ"];
    L.forEach((s, i) => carve(g, s, 60, 250 + i * 105, 62, "FreeSerif"));
    return c;
  }
  const { c, g } = stoneCanvas(1100, 620, "oss", [218, 204, 176]);
  // Chip-carved frame + two six-petal rosettes, as on decorated ossuaries.
  g.strokeStyle = "rgba(70,55,38,0.85)";
  g.lineWidth = 6;
  g.strokeRect(40, 40, 1020, 540);
  g.strokeRect(70, 70, 960, 480);
  [[300, 310], [800, 310]].forEach(([cx, cy]) => {
    for (const r of [190, 172]) {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.beginPath();
      g.arc(cx + Math.cos(a) * 85, cy + Math.sin(a) * 85, 85, a + Math.PI - 1.05, a + Math.PI + 1.05);
      g.stroke();
    }
  });
  g.save();
  g.translate(560, 120);
  g.rotate(-0.03);
  carve(g, "יהוסף בר קיפא", -140, 0, 46, "FreeSerif");
  g.restore();
  return c;
};

const Rig: React.FC<{ t: number }> = () => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = 30;
  camera.position.set(0, 0.25, 4.2);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  return null;
};

const Stone: React.FC<{ kind: Kind3D; rot: number; rise: number }> = ({ kind, rot, rise }) => {
  const mats = useMemo(() => {
    const face = new THREE.CanvasTexture(faceTexture(kind));
    face.colorSpace = THREE.SRGBColorSpace;
    const side = new THREE.CanvasTexture(stoneCanvas(512, 512, `${kind}side`).c);
    side.colorSpace = THREE.SRGBColorSpace;
    const m = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: 0.95 });
    const s = m(side), f = m(face);
    return [s, s, s, s, f, s];
  }, [kind]);
  const dims: [number, number, number] = kind === "pilate" ? [1.64, 1.3, 0.4] : kind === "warning" ? [1.1, 1.5, 0.32] : [1.8, 1.0, 0.85];
  return (
    <mesh material={mats} rotation={[0.06, rot, 0]} position={[0, -0.05 + (1 - rise) * -0.4, 0]}>
      <boxGeometry args={dims} />
    </mesh>
  );
};

const Plan: React.FC<{ kind: KindPlan; p: number }> = ({ kind, p }) => {
  const dash = (len: number, k: number) => ({ strokeDasharray: `${len * Math.min(1, Math.max(0, p * 1.4 - k * 0.15))} ${len}` });
  const st = { fill: "none", stroke: "#cfe3ff", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const dim = { fill: "none", stroke: "#7fa8d8", strokeWidth: 2 };
  const txt = { fill: "#cfe3ff", fontFamily: fonts.label, fontSize: 28, letterSpacing: 3 };
  if (kind === "boat")
    return (
      <svg viewBox="0 0 900 600" width={900} height={600}>
        <path d="M60,250 C200,330 700,330 840,230 L820,200 C650,240 250,240 80,215 Z" {...st} {...dash(1700, 0)} />
        <path d="M80,215 C250,240 650,240 820,200" {...st} strokeOpacity={0.6} {...dash(800, 1)} />
        {[160, 260, 360, 460, 560, 660, 750].map((x, i) => <path key={i} d={`M${x},${232 + Math.abs(450 - x) * 0.02} L${x},${300 - Math.abs(450 - x) * 0.05}`} {...st} strokeWidth={2} strokeOpacity={0.55} {...dash(80, 2)} />)}
        <path d="M60,400 C200,330 700,330 840,410 C700,490 200,490 60,400 Z" {...st} {...dash(1700, 3)} />
        <path d="M60,540 L840,540 M60,525 L60,555 M840,525 L840,555" {...dim} {...dash(820, 4)} />
        <text x={450} y={585} textAnchor="middle" {...txt} opacity={prog(p, 0.75, 0.2)}>8.2 m</text>
        <path d="M880,340 L880,460 M865,340 L895,340 M865,460 L895,460" {...dim} {...dash(200, 4)} />
        <text x={880} y={330} textAnchor="middle" {...txt} opacity={prog(p, 0.8, 0.2)}>2.3 m</text>
        <text x={60} y={120} {...txt} fontSize={30} opacity={prog(p, 0.2, 0.2)}>SIDE</text>
        <text x={60} y={370} {...txt} fontSize={30} opacity={prog(p, 0.5, 0.2)}>PLAN</text>
      </svg>
    );
  if (kind === "heel")
    return (
      <svg viewBox="0 0 900 600" width={900} height={600}>
        <path d="M250,200 C330,150 520,150 600,210 C660,250 680,330 640,380 C600,430 470,440 360,430 C260,420 200,380 200,310 C200,260 215,225 250,200 Z" {...st} {...dash(1500, 0)} />
        <rect x={110} y={270} width={110} height={90} {...st} strokeOpacity={0.7} {...dash(400, 1)} />
        <text x={165} y={250} textAnchor="middle" {...txt} fontSize={22} opacity={prog(p, 0.4, 0.2)}>OLIVE WOOD</text>
        <path d="M40,315 L720,315" stroke="#ffb27a" strokeWidth={9} strokeLinecap="round" {...dash(700, 2)} />
        <path d="M40,290 L40,340" stroke="#ffb27a" strokeWidth={14} {...dash(60, 2)} />
        <path d="M720,315 C760,315 770,345 745,360" stroke="#ffb27a" strokeWidth={9} fill="none" {...dash(80, 3)} />
        <path d="M40,470 L720,470 M40,455 L40,485 M720,455 L720,485" {...dim} {...dash(700, 4)} />
        <text x={380} y={515} textAnchor="middle" {...txt} opacity={prog(p, 0.8, 0.2)}>IRON NAIL · 11.5 cm</text>
        <text x={420} y={140} textAnchor="middle" {...txt} opacity={prog(p, 0.3, 0.2)}>RIGHT HEEL BONE</text>
      </svg>
    );
  return (
    <svg viewBox="0 0 900 600" width={900} height={600}>
      <rect x={120} y={80} width={660} height={440} {...st} {...dash(2200, 0)} />
      <rect x={160} y={120} width={580} height={360} {...st} strokeOpacity={0.6} {...dash(1900, 1)} />
      <rect x={200} y={160} width={500} height={280} {...st} strokeOpacity={0.45} {...dash(1600, 2)} />
      {[[300, 230], [600, 230], [300, 370], [600, 370]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={16} {...st} {...dash(110, 3)} />)}
      <rect x={425} y={275} width={50} height={50} fill="#cfe3ff" opacity={prog(p, 0.75, 0.2) * 0.8} />
      <text x={450} y={260} textAnchor="middle" {...txt} fontSize={22} opacity={prog(p, 0.8, 0.2)}>CARVED STONE</text>
      <text x={450} y={60} textAnchor="middle" {...txt} opacity={prog(p, 0.6, 0.2)}>BENCHES ON ALL SIDES · FACING INWARD</text>
      <path d="M120,560 L780,560" {...dim} {...dash(660, 4)} />
      <text x={450} y={592} textAnchor="middle" {...txt} opacity={prog(p, 0.85, 0.2)}>≈ 11 m</text>
    </svg>
  );
};

/**
 * "Exhibit" shot: an archaeological find, either as a rotating 3D stone
 * (Pilate stone, Temple warning, ossuary) or a blueprint that draws itself,
 * with a typed evidence card. Hook device: hard proof on screen.
 */
export const Evidence: React.FC<{
  kind: Kind3D | KindPlan;
  no: number;
  title: string;
  found: string;
  lines: { at: number; text: string }[];
  caption?: string;
}> = ({ kind, no, title, found, lines, caption }) => {
  const t = useT();
  const { start, end } = useShot();
  const lt = t - start;
  const is3D = kind === "pilate" || kind === "warning" || kind === "ossuary";
  const k = prog(t, start, end - start + 0.5, Easing.inOut(Easing.sin));
  const rot = interpolate(k, [0, 1], [-0.55, 0.3]);
  const rise = prog(lt, 0.1, 1.2, Easing.out(Easing.cubic));
  const card = prog(lt, 0.5, 0.6, Easing.out(Easing.cubic));
  const sweep = interpolate(lt, [0.3, 2.3], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: is3D ? "radial-gradient(ellipse at 32% 50%, #3a2f24 0%, #0c0a08 70%)" : "#0d1b2e" }}>
      {!is3D ? (
        <AbsoluteFill
          style={{
            backgroundImage: "linear-gradient(rgba(127,168,216,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(127,168,216,0.12) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
      ) : null}
      <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.07, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1100, height: 1080 }}>
        {is3D ? (
          <ThreeCanvas width={1100} height={1080} gl={{ antialias: true, alpha: true }}>
            <Rig t={t} />
            <ambientLight intensity={0.35} />
            <directionalLight position={[Math.sin(lt * 0.4) * 3 - 2, 1.5, 3]} intensity={2.6} color="#ffe2b8" />
            <directionalLight position={[3, -1, 1]} intensity={0.5} color="#9ab3ff" />
            <Stone kind={kind as Kind3D} rot={rot} rise={rise} />
          </ThreeCanvas>
        ) : (
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", scale: String(0.96 + k * 0.05) }}>
            <Plan kind={kind as KindPlan} p={prog(lt, 0.2, 3.2, Easing.inOut(Easing.quad))} />
          </AbsoluteFill>
        )}
        {caption ? (
          <div style={{ position: "absolute", left: 80, bottom: 70, fontFamily: fonts.label, fontSize: 22, letterSpacing: 3, color: "rgba(239,230,210,0.55)" }}>{caption}</div>
        ) : null}
      </div>
      <div
        style={{
          position: "absolute", left: 1110, top: 170, width: 720, opacity: card, translate: `${(1 - card) * 80}px 0`,
          background: colors.paper, padding: "40px 48px 46px", boxShadow: "0 30px 80px rgba(0,0,0,0.6)", rotate: "1deg",
        }}
      >
        <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "multiply", opacity: 0.3 }} />
        <div style={{ position: "relative" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 30, letterSpacing: 8, color: colors.red }}>EVIDENCE</div>
            <div style={{ fontFamily: fonts.type, fontSize: 30, color: colors.inkSoft }}>№ {String(no).padStart(2, "0")}</div>
          </div>
          <div
            style={{
              fontFamily: fonts.display, fontWeight: 800, fontSize: 64, lineHeight: 1.05, color: colors.ink, marginTop: 14,
              backgroundImage: `linear-gradient(100deg, ${colors.ink} ${sweep - 12}%, #8a6a2a ${sweep}%, ${colors.ink} ${sweep + 12}%)`,
              WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent",
            }}
          >
            {title}
          </div>
          <div style={{ height: 3, background: colors.ink, margin: "20px 0 18px", width: `${card * 100}%` }} />
          <div style={{ fontFamily: fonts.type, fontSize: 30, color: colors.inkSoft, marginBottom: 14 }}>FOUND: {found}</div>
          {lines.map((l, i) => {
            const n = Math.floor(Math.max(0, t - l.at) * 40);
            if (n <= 0) return null;
            return (
              <div key={i} style={{ fontFamily: fonts.type, fontSize: 33, lineHeight: 1.35, color: colors.ink, marginTop: 8 }}>
                {l.text.slice(0, n)}
              </div>
            );
          })}
        </div>
      </div>
      <Cue at={start + 0.1} sfx="boom" vol={0.35} />
      <Cue at={start + 0.5} sfx="paper" vol={0.45} />
      {lines.map((l, i) => <TypeCues key={i} at={l.at} chars={l.text.length} />)}
    </AbsoluteFill>
  );
};

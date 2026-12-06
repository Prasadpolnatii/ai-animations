import { evolvePath, getLength, getPointAtLength } from "@remotion/paths";
import { loadFont } from "@remotion/fonts";
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { judaeaPath, landPath, MAP, nodeArrival, NODES, placeXY, ROUTES, routePath } from "./geo";

loadFont({ family: "Montserrat", url: staticFile("montserrat-latin-900-normal.woff2"), weight: "900" });
loadFont({ family: "Montserrat", url: staticFile("montserrat-latin-700-normal.woff2"), weight: "700" });

export const conceptDSchema = z.object({
  headline: z.string(),
  from: z.string(),
  to: z.string(),
  place: z.string(),
});

const GOLD = "#ffc844";
const GOLD_SOFT = "rgba(255,214,140,";
const NAVY = "#050b1c";
const [JX, JY] = MAP.jerusalemAt;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.33, 0, 0.2, 1);

// ---------- map ----------

const Coastlines: React.FC<{ opacity: number }> = ({ opacity }) => (
  <g opacity={opacity}>
    <path d={landPath} fill="none" stroke={`${GOLD_SOFT}0.35)`} strokeWidth={4} filter="url(#soft)" />
    <path d={landPath} fill="none" stroke={`${GOLD_SOFT}0.62)`} strokeWidth={1.1} />
  </g>
);

const Judaea: React.FC<{ frame: number }> = ({ frame }) => {
  const on = interpolate(frame, [14, 40], [0, 1], { ...clamp, easing: ease });
  const pulse = 0.85 + 0.15 * Math.sin((frame / 30) * Math.PI * 1.2);
  return (
    <g opacity={on}>
      <circle cx={JX - 2} cy={JY - 16} r={110} fill="url(#judaeaHalo)" style={{ mixBlendMode: "screen" }} opacity={pulse} />
      {/* the land of Judaea and Galilee itself; its west edge follows the coast */}
      <path d={judaeaPath} fill="#ffb02e" stroke="#ffb02e" strokeWidth={22} strokeLinejoin="round" opacity={pulse} filter="url(#bloom)" />
      <path d={judaeaPath} fill="#ffd257" stroke="#ffd257" strokeWidth={8} strokeLinejoin="round" opacity={pulse} filter="url(#glow)" />
      <path d={judaeaPath} fill="url(#judaeaFill)" stroke="rgba(40,22,2,0.85)" strokeWidth={4.5} strokeLinejoin="round" paintOrder="stroke" />
      <path d={judaeaPath} fill="none" stroke="#fff6dc" strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
};

const Route: React.FC<{ d: string; progress: number; width: number }> = ({ d, progress, width }) => {
  const len = useMemo(() => getLength(d), [d]);
  if (progress <= 0) return null;
  const { strokeDasharray, strokeDashoffset } = evolvePath(progress, d);
  const head = getPointAtLength(d, len * progress)!;
  // the line warms from pale gold at Jerusalem to deep amber at its far end
  const id = `rg-${d.length}`;
  const [a, b] = [getPointAtLength(d, 0)!, getPointAtLength(d, len)!];
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={a.x} y1={a.y} x2={b.x} y2={b.y}>
          <stop offset="0" stopColor="#fff0c0" />
          <stop offset="1" stopColor="#f0a02c" />
        </linearGradient>
      </defs>
      <path d={d} fill="none" stroke="#ffb340" strokeOpacity={0.7} strokeWidth={width * 3.6} strokeLinecap="round"
        filter="url(#glow)" strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} />
      <path d={d} fill="none" stroke="rgba(4,8,20,0.75)" strokeWidth={width + 2.2} strokeLinecap="round"
        strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} />
      <path d={d} fill="none" stroke={`url(#${id})`} strokeWidth={width} strokeLinecap="round"
        strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} />
      {progress < 1 && <circle cx={head.x} cy={head.y} r={width * 2.2} fill="#fff6d8" filter="url(#glow)" />}
    </g>
  );
};

const Nodes: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => (
  <g>
    {NODES.map((p) => {
      const s = spring({ frame: frame - (nodeArrival.get(p) ?? 999), fps, config: { damping: 12, stiffness: 160 } });
      const [x, y] = placeXY(p);
      const big = p === "rome";
      return (
        <g key={p} transform={`translate(${x},${y}) scale(${s})`}>
          <circle r={big ? 15 : 10} fill="#ffb340" opacity={0.55} filter="url(#glow)" />
          <circle r={big ? 6.5 : 4.6} fill="#fff3cf" stroke="rgba(4,8,20,0.8)" strokeWidth={1.4} />
        </g>
      );
    })}
  </g>
);

const JerusalemMarker: React.FC<{ frame: number; fps: number; label: string }> = ({ frame, fps, label }) => {
  const pop = spring({ frame: frame - 18, fps, config: { damping: 10, stiffness: 140 } });
  const labelOn = interpolate(frame, [40, 58], [0, 1], { ...clamp, easing: ease });
  const period = 54;
  return (
    <g>
      {[0, 1, 2].map((i) => {
        const t = (((frame - 18 + (i * period) / 3) % period) + period) % period / period;
        return frame < 18 ? null : (
          <circle key={i} cx={JX} cy={JY} r={10 + 62 * t} fill="none" stroke="#ffe2a0" strokeWidth={2.4 * (1 - t) + 0.4}
            opacity={(1 - t) * 0.85} />
        );
      })}
      <g transform={`translate(${JX},${JY}) scale(${pop})`}>
        <circle r={14} fill="#fff0c0" opacity={0.7} filter="url(#glow)" />
        <circle r={5.5} fill="#ffffff" stroke="#2a1804" strokeWidth={2} />
      </g>
      <text x={JX - 24} y={JY - 30} textAnchor="end" fontFamily="Montserrat" fontWeight={700} fontSize={23}
        letterSpacing={4} fill="#fff4d6" opacity={labelOn} stroke="rgba(3,7,18,0.85)" strokeWidth={5} paintOrder="stroke">
        {label}
      </text>
    </g>
  );
};

const MapLayer: React.FC<{ frame: number; fps: number; place: string }> = ({ frame, fps, place }) => {
  // start close on Judaea, pull back to reveal the Roman Mediterranean
  const zoom = interpolate(frame, [0, 96], [1.75, 1], { ...clamp, easing: ease });
  const fade = interpolate(frame, [0, 14], [0, 1], clamp);
  const coast = interpolate(frame, [6, 40], [0, 1], clamp);
  const routes = useMemo(() => ROUTES.map((r) => ({ ...r, d: routePath(r) })), []);
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${JX}px ${JY}px`, opacity: fade }}>
      <Img src={staticFile("basemap.jpg")} style={{ width: MAP.width, height: MAP.height }} />
      <svg width={MAP.width} height={MAP.height} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={6} /></filter>
          <filter id="bloom" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation={14} /></filter>
          <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={2.5} /></filter>
          <radialGradient id="judaeaHalo">
            <stop offset="0" stopColor="rgba(255,205,110,0.85)" />
            <stop offset="0.4" stopColor="rgba(255,160,60,0.32)" />
            <stop offset="1" stopColor="rgba(255,140,40,0)" />
          </radialGradient>
          <linearGradient id="judaeaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffbe6" />
            <stop offset="1" stopColor="#ffd35a" />
          </linearGradient>
        </defs>
        <Coastlines opacity={coast} />
        <Judaea frame={frame} />
        {routes.map((r) => (
          <Route key={r.id} d={r.d} width={r.width}
            progress={interpolate(frame, [r.start, r.start + r.frames], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) })} />
        ))}
        <Nodes frame={frame} fps={fps} />
        <JerusalemMarker frame={frame} fps={fps} label={place} />
      </svg>
    </AbsoluteFill>
  );
};

// ---------- type ----------

const Arrow: React.FC<{ progress: number }> = ({ progress }) => {
  const d = "M6,40 L86,40 M64,18 L88,40 L64,62";
  const { strokeDasharray, strokeDashoffset } = evolvePath(progress, d);
  return (
    <svg width={96} height={80} viewBox="0 0 96 80" style={{ margin: "0 14px", overflow: "visible", filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.9))" }}>
      <path d={d} fill="none" stroke={GOLD} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset} />
    </svg>
  );
};

const Titles: React.FC<{ frame: number; fps: number; headline: string; from: string; to: string }> = ({ frame, fps, headline, from, to }) => {
  const box = interpolate(frame, [96, 118], [0, 100], { ...clamp, easing: ease });
  const boxIn = spring({ frame: frame - 96, fps, config: { damping: 14 } });
  const fromIn = spring({ frame: frame - 116, fps, config: { damping: 14 } });
  const arrow = interpolate(frame, [124, 142], [0, 1], { ...clamp, easing: ease });
  const toIn = spring({ frame: frame - 136, fps, config: { damping: 12 } });
  const shadow = "0 4px 0 rgba(0,0,0,0.35), 0 6px 22px rgba(0,0,0,0.95)";
  return (
    <div style={{ position: "absolute", left: 40, top: 466, fontFamily: "Montserrat", fontWeight: 900, lineHeight: 1 }}>
      <div style={{
        display: "inline-block", padding: "10px 20px 6px", fontSize: 76, letterSpacing: 1, color: NAVY,
        background: "linear-gradient(180deg,#ffe08a 0%,#ffc844 55%,#e9a234 100%)", borderRadius: 6,
        boxShadow: "0 10px 30px rgba(0,0,0,0.75)", clipPath: `inset(0 ${100 - box}% 0 0 round 6px)`,
        transform: `translateY(${(1 - boxIn) * 16}px)`,
      }}>
        {headline}
      </div>
      <div style={{ display: "flex", alignItems: "center", marginTop: 18, fontSize: 80, letterSpacing: 0.5 }}>
        <span style={{ color: "#ffffff", textShadow: shadow, opacity: fromIn, transform: `translateX(${(1 - fromIn) * -24}px)` }}>{from}</span>
        <Arrow progress={arrow} />
        <span style={{ color: GOLD, textShadow: shadow, opacity: toIn, transform: `scale(${0.8 + 0.2 * toIn})`, transformOrigin: "left center", display: "inline-block" }}>{to}</span>
      </div>
    </div>
  );
};

// ---------- composition ----------

export const ConceptD: React.FC<z.infer<typeof conceptDSchema>> = ({ headline, from, to, place }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const portraitIn = interpolate(frame, [38, 84], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ backgroundColor: NAVY }}>
      <MapLayer frame={frame} fps={fps} place={place} />
      {/* settle the map into darkness behind the portrait and under the headline */}
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(3,6,15,0) 57%, rgba(3,6,15,0.78) 70%, rgba(3,6,15,0.96) 100%)", opacity: portraitIn }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 46% at 12% 100%, rgba(2,5,14,0.9) 0%, rgba(2,5,14,0.6) 50%, rgba(2,5,14,0) 100%)" }} />
      <Img src={staticFile("portrait.png")} style={{
        position: "absolute", top: 0, left: 236 + (1 - portraitIn) * 90, width: 1080, height: 720,
        opacity: portraitIn, filter: "contrast(1.05) saturate(1.04)",
      }} />
      <Titles frame={frame} fps={fps} headline={headline} from={from} to={to} />
    </AbsoluteFill>
  );
};

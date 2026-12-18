import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CityPin, CountUp, HandNote, MapLabel, MarkerRoute, smooth } from "../components/Annotations";
import { PaperMap } from "../components/PaperMap";
import { Sfx } from "../components/Sfx";
import { cameraAt, distanceKm, LonLat, PLACES } from "../lib/geo";
import { colors, fonts } from "../theme";
import { lineStart, rel, scene, wordAt } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const S = "galilee" as const;

// Hill-country road via Samaria (one of the routes Galilean pilgrims used).
const ROUTE: LonLat[] = [
  PLACES.nazareth,
  [35.30, 32.46], // Jenin / Ginae
  [35.262, 32.213], // Shechem
  [35.222, 31.93], // Bethel
  PLACES.jerusalem,
];
const ROUTE_KM = Math.round(ROUTE.reduce((acc, p, i) => (i ? acc + distanceKm(ROUTE[i - 1], p) : 0), 0) / 5) * 5;

/** Hook #4: the personal open loop — "here's what I can't stop thinking about". */
export const GalileeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const dur = scene(S).duration;

  const tS5 = rel(S, lineStart("s5"));
  const tNaz = rel(S, wordAt("s6", "Nazareth"));
  const tVillage = rel(S, wordAt("s6", "village"));
  const tKm = rel(S, wordAt("s6", "hundred kilometers"));
  const routeStart = tKm - 6;
  const routeEnd = Math.min(dur - 24, routeStart + 80);

  const cam = cameraAt(frame, [
    { t: 0, lon: 24.0, lat: 37.6, zoom: 5.78 },
    { t: tS5 + 4, lon: 25.5, lat: 37.0, zoom: 5.85 },
    { t: tS5 + 44, lon: 35.3, lat: 32.25, zoom: 8.3, ease: Easing.bezier(0.7, 0, 0.2, 1) },
    { t: tNaz - 6, lon: 35.3, lat: 32.4, zoom: 8.6, ease: Easing.inOut(Easing.sin) },
    { t: tNaz + 26, lon: 35.32, lat: 32.6, zoom: 10.5 },
    { t: routeStart + 4, lon: 35.32, lat: 32.58, zoom: 10.55 },
    { t: routeStart + 44, lon: 35.27, lat: 32.22, zoom: 10.0, ease: Easing.inOut(Easing.sin) },
    { t: dur, lon: 35.235, lat: 31.782, zoom: 12.3, ease: Easing.bezier(0.5, 0, 0.3, 1) },
  ]);
  const routeP = interpolate(frame, [routeStart, routeEnd], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });

  return (
    <AbsoluteFill>
      <PaperMap
        cam={cam}
        paper={0.3}
        overlay={(project) => {
          const naz = project(PLACES.nazareth);
          const jlm = project(PLACES.jerusalem);
          const pts = smooth(ROUTE.map(project), 14);
          const mid = project([35.262, 32.213]);
          const labels = interpolate(cam.zoom, [8.0, 8.5, 11.2, 11.8], [0, 1, 1, 0], clamp);
          return (
            <>
              <MapLabel {...xy(project([34.35, 32.55]))} text="Mediterranean Sea" rotate={-72} size={34} opacity={labels * 0.8} color="rgba(240,240,232,0.85)" />
              <MapLabel {...xy(project([35.585, 32.86]))} text="Sea of Galilee" size={30} opacity={labels} />
              <MapLabel {...xy(project([35.62, 32.25]))} text="Jordan River" rotate={-84} size={28} opacity={labels * 0.9} />
              <MapLabel {...xy(project([35.5, 31.55]))} text="Dead Sea" rotate={-80} size={30} opacity={labels} color="rgba(240,240,232,0.9)" />
              <MapLabel {...xy(project([35.42, 32.98]))} text="GALILEE" italic={false} size={40} opacity={labels * 0.75} />
              <MapLabel {...xy(project([35.05, 31.62]))} text="JUDEA" italic={false} size={40} opacity={labels * 0.75} />
              <MapLabel {...xy(project([35.1, 32.27]))} text="SAMARIA" italic={false} size={34} opacity={labels * 0.6} />

              <MarkerRoute points={pts} progress={routeP} dashed width={7} />
              <CityPin x={naz[0]} y={naz[1]} label="NAZARETH" at={tNaz} side="right" />
              <HandNote x={naz[0] + 40} y={naz[1] + 40} text="pop. a few hundred?" size={46} at={tVillage} rotate={-3} color={colors.ink} />
              <CityPin x={jlm[0]} y={jlm[1]} label="JERUSALEM" at={routeEnd - 4} side="right" />
              {frame > routeStart + 10 ? (
                <div
                  style={{
                    position: "absolute", left: mid[0] - 40, top: mid[1], translate: "-100% -50%", rotate: "-3deg",
                    background: colors.ink, color: colors.paper, padding: "8px 18px", boxShadow: "0 8px 20px rgba(0,0,0,0.45)",
                    opacity: interpolate(frame, [routeStart + 10, routeStart + 18], [0, 1], clamp),
                  }}
                >
                  <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 46, letterSpacing: 2 }}>
                    ≈ <CountUp from={0} to={ROUTE_KM} at={routeStart + 10} dur={routeEnd - routeStart - 10} /> KM
                  </div>
                  <div style={{ fontFamily: fonts.type, fontSize: 24 }}>about 3–4 days on foot</div>
                </div>
              ) : null}
            </>
          );
        }}
      />

      <Sfx name="heartbeat" at={tS5 + 2} volume={0.7} />
      <Sfx name="whoosh_long" at={tS5 + 6} volume={0.6} />
      <Sfx name="rm_whoosh" at={tS5 + 20} volume={0.25} />
      <Sfx name="pop" at={tNaz} volume={0.7} />
      <Sfx name="marker" at={tVillage} volume={0.3} durationInFrames={16} />
      <Sfx name="marker_long" at={routeStart} volume={0.4} durationInFrames={routeEnd - routeStart} />
      {Array.from({ length: 14 }).map((_, i) => <Sfx key={i} name="tick" at={routeStart + 10 + i * 4} volume={0.22} />)}
      <Sfx name="pop" at={routeEnd - 4} volume={0.7} />
      <Sfx name="whoosh_long" at={dur - 26} volume={0.45} />
    </AbsoluteFill>
  );
};

const xy = ([x, y]: [number, number]) => ({ x, y });

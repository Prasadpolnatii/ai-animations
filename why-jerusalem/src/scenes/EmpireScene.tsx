import React from "react";
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CityPin, CountUp, HandNote, MarkerFilterDefs, MarkerRoute, smooth } from "../components/Annotations";
import { PaperMap } from "../components/PaperMap";
import { Sfx } from "../components/Sfx";
import { ROMAN_CITIES, ROMAN_EMPIRE_AD30 } from "../data/history";
import { cameraAt, distanceKm, PLACES } from "../lib/geo";
import { colors, fonts } from "../theme";
import { lineStart, rel, scene, wordAt } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const S = "empire" as const;

/** Hook #2: scale contrast. A superpower vs. one man in a backwater. */
export const EmpireScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const dur = scene(S).duration;

  const tEmpire = rel(S, wordAt("s2", "empire"));
  const tNothing = rel(S, wordAt("s2", "nothing"));
  const tCrucified = rel(S, wordAt("s2", "crucified"));
  const tNobody = rel(S, wordAt("s2", "Nobody"));
  const tS3 = rel(S, lineStart("s3"));
  const tYears = rel(S, wordAt("s3", "three hundred"));
  const tBow = rel(S, wordAt("s3", "bow"));

  const cam = cameraAt(frame, [
    { t: 0, lon: 15.5, lat: 40.8, zoom: 5.5 },
    { t: tNobody, lon: 20.5, lat: 39.0, zoom: 5.62, ease: Easing.inOut(Easing.sin) },
    { t: tS3 + 10, lon: 23.0, lat: 37.8, zoom: 5.62 },
    { t: dur, lon: 24.0, lat: 37.6, zoom: 5.78, ease: Easing.inOut(Easing.sin) },
  ]);

  const romeToJlm = Math.round(distanceKm(PLACES.rome, PLACES.jerusalem) / 10) * 10;
  const empireDraw = interpolate(frame, [4, 4 + 50], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const gold = interpolate(frame, [tBow, tBow + 18], [0, 1], clamp);
  const crossesOut = interpolate(frame, [tS3 - 6, tS3 + 10], [1, 0], clamp);

  return (
    <AbsoluteFill>
      <PaperMap
        cam={cam}
        paper={0.32}
        overlay={(project) => {
          const poly = ROMAN_EMPIRE_AD30.map(project);
          const d = poly.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("") + "Z";
          const rome = project(PLACES.rome);
          const jlm = project(PLACES.jerusalem);
          const mid: [number, number] = [(rome[0] + jlm[0]) / 2, (rome[1] + jlm[1]) / 2 + 70];
          const route = smooth([rome, mid, jlm], 24);
          const routeP = interpolate(frame, [tNobody, tNobody + 38], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
          const hatch = gold > 0 ? colors.gold : colors.red;
          return (
            <>
              <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
                <MarkerFilterDefs />
                <defs>
                  <pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                    <line x1="0" y1="0" x2="0" y2="14" stroke={hatch} strokeWidth="3" strokeOpacity={0.35 + gold * 0.15} />
                  </pattern>
                  <clipPath id="empireReveal">
                    <circle cx={rome[0]} cy={rome[1]} r={empireDraw * 1900} />
                  </clipPath>
                </defs>
                <g clipPath="url(#empireReveal)">
                  <path d={d} fill="url(#hatch)" />
                  <path d={d} fill={colors.gold} fillOpacity={gold * 0.22} />
                  <path d={d} fill="none" stroke={gold > 0.5 ? colors.gold : colors.red} strokeWidth={4} strokeDasharray="14 9" filter="url(#marker)" />
                </g>
              </svg>
              {/* IMPERIUM ROMANUM title across the map */}
              <div
                style={{
                  position: "absolute", left: project([16, 46.6])[0], top: project([16, 46.6])[1], translate: "-50% -50%",
                  fontFamily: fonts.display, fontWeight: 900, fontSize: 64, letterSpacing: 18, color: colors.redDeep,
                  opacity: interpolate(frame, [30, 50], [0, 0.85], clamp), whiteSpace: "nowrap", rotate: "-4deg",
                }}
              >
                IMPERIVM ROMANVM
              </div>
              <div
                style={{
                  position: "absolute", left: project([16, 44.7])[0], top: project([16, 44.7])[1], translate: "-50% -50%",
                  fontFamily: fonts.type, fontSize: 26, color: colors.ink, opacity: interpolate(frame, [44, 60], [0, 0.8], clamp), rotate: "-4deg",
                }}
              >
                c. AD 30 · approximate extent
              </div>

              {/* Rome crucified thousands: crosses pop across the empire */}
              <div style={{ opacity: crossesOut }}>
                {ROMAN_CITIES.map((c, i) => {
                  const t0 = tCrucified + i * 1.1;
                  if (frame < t0) return null;
                  const p = project([c[0] + (random(`cx${i}`) - 0.5) * 0.8, c[1] + (random(`cy${i}`) - 0.5) * 0.6]);
                  const sp = spring({ frame: frame - t0, fps, config: { damping: 10, stiffness: 250 } });
                  return (
                    <div key={i} style={{ position: "absolute", left: p[0], top: p[1], translate: "-50% -60%", scale: String(sp), fontFamily: fonts.display, fontWeight: 900, fontSize: 40, color: colors.ink, textShadow: "0 2px 4px rgba(239,230,210,0.9)" }}>
                      †
                    </div>
                  );
                })}
              </div>

              <MarkerRoute points={route} progress={routeP} dashed width={6} />
              {frame > tNobody + 16 ? (
                <div
                  style={{
                    position: "absolute", left: mid[0], top: mid[1] + 34, translate: "-50% 0", rotate: "8deg",
                    fontFamily: fonts.label, fontWeight: 700, fontSize: 40, color: colors.paper, background: colors.red,
                    padding: "2px 16px", letterSpacing: 2, boxShadow: "0 6px 16px rgba(0,0,0,0.35)",
                  }}
                >
                  <CountUp from={0} to={romeToJlm} at={tNobody + 16} dur={26} /> KM
                </div>
              ) : null}

              <CityPin x={rome[0]} y={rome[1]} label="ROMA" sub="the capital" at={tEmpire} side="left" size={1.05} />
              <CityPin x={jlm[0]} y={jlm[1]} label="Jerusalem" at={tNothing} side="right" size={0.75} pulse={false} />
              <HandNote x={jlm[0] - 80} y={jlm[1] + 40} text="a backwater province" size={42} at={tNothing + 8} rotate={-3} color={colors.ink} />

              {/* Chi-Rho over Rome: the empire bows */}
              {frame >= tBow ? (
                <div
                  style={{
                    position: "absolute", left: rome[0] + 95, top: rome[1] - 40, translate: "-50% -50%",
                    scale: String(interpolate(spring({ frame: frame - tBow, fps, config: { damping: 12, stiffness: 260, mass: 0.6 } }), [0, 1], [3, 1])),
                    fontFamily: fonts.display, fontSize: 210, color: colors.gold, lineHeight: 1,
                    textShadow: "0 6px 0 #6b4e12, 0 14px 30px rgba(0,0,0,0.55)",
                  }}
                >
                  ☧
                </div>
              ) : null}
            </>
          );
        }}
      />

      {/* AD 33 -> AD 312 year card */}
      {frame >= tS3 ? (
        <div
          style={{
            position: "absolute", left: 960, bottom: 120, translate: "-50% 0",
            opacity: interpolate(frame, [tS3, tS3 + 6], [0, 1], clamp),
            scale: String(interpolate(spring({ frame: frame - tS3, fps, config: { damping: 14 } }), [0, 1], [0.85, 1])),
            background: colors.ink, color: colors.paper, padding: "14px 46px 18px", textAlign: "center",
            boxShadow: "0 18px 40px rgba(0,0,0,0.55)", rotate: "-1deg",
          }}
        >
          <div style={{ fontFamily: fonts.display, fontWeight: 900, fontSize: 128, lineHeight: 1 }}>
            AD <CountUp from={33} to={312} at={tYears} dur={Math.max(20, tBow - tYears)} />
          </div>
          <div style={{ fontFamily: fonts.type, fontSize: 30, marginTop: 8, opacity: interpolate(frame, [tBow, tBow + 10], [0, 1], clamp) }}>
            Emperor Constantine embraces the faith
          </div>
        </div>
      ) : null}

      <Sfx name="rm_whip" at={0} volume={0.45} />
      <Sfx name="marker_long" at={4} volume={0.35} durationInFrames={50} />
      <Sfx name="pop" at={tEmpire} volume={0.7} />
      <Sfx name="pop" at={tNothing} volume={0.5} />
      {ROMAN_CITIES.map((_, i) => (i % 3 === 0 ? <Sfx key={i} name="tick" at={tCrucified + i * 1.1} volume={0.35} /> : null))}
      <Sfx name="marker" at={tNobody} volume={0.45} durationInFrames={38} />
      {Array.from({ length: 9 }).map((_, i) => <Sfx key={`c${i}`} name="tick" at={tNobody + 16 + i * 3} volume={0.25} />)}
      <Sfx name="paper" at={tS3} volume={0.5} />
      {Array.from({ length: 12 }).map((_, i) => <Sfx key={`y${i}`} name="tick" at={tYears + i * 2.2} volume={0.3} />)}
      <Sfx name="thud" at={tBow} volume={0.9} />
      <Sfx name="boom" at={tBow} volume={0.4} />
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, Img, staticFile, useVideoConfig } from "remotion";
import { Camera, makeProjector } from "../lib/geo";
import { SAT_CREDIT, satLayers, satPath } from "../lib/satTiles";
import { colors, fonts } from "../theme";
import { PaperOverlay } from "./FilmLook";
import { MapOverlay } from "./PaperMap";

/** Rough camera altitude for the HUD: the ground width in view, in km. */
const viewKm = (cam: Camera, w: number) => (w * 156.543 * Math.cos((cam.lat * Math.PI) / 180)) / 2 ** cam.zoom;

const fmtCoord = (v: number, pos: string, neg: string) => {
  const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = Math.round(((a - d) * 60 - m) * 60);
  return `${d}°${String(m).padStart(2, "0")}′${String(s % 60).padStart(2, "0")}″ ${v >= 0 ? pos : neg}`;
};

/**
 * Real satellite imagery under the map overlays: same camera and projection
 * as PaperMap, so pins, routes and labels line up exactly.
 */
export const SatelliteMap: React.FC<{ cam: Camera; overlay?: MapOverlay; paper?: number; hud?: boolean; night?: number }> = ({
  cam, overlay, paper = 0.16, hud = true, night = 0,
}) => {
  const { width, height } = useVideoConfig();
  const project = makeProjector(cam, width, height);
  const layers = satLayers(cam, width, height);
  const km = viewKm(cam, width);

  return (
    <AbsoluteFill style={{ backgroundColor: "#1d2a33", overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: `saturate(0.92) contrast(1.04) brightness(${(0.86 - night * 0.5).toFixed(3)}) sepia(0.08)` }}>
        {layers.map((l) => (
          <AbsoluteFill key={l.z} style={{ opacity: l.opacity }}>
            {l.tiles.map((t) => (
              <Img
                key={`${t.z}/${t.x}/${t.y}/${Math.round(t.left)}`}
                src={staticFile(satPath(t))}
                style={{ position: "absolute", left: t.left, top: t.top, width: t.size + 0.75, height: t.size + 0.75, maxWidth: "none" }}
              />
            ))}
          </AbsoluteFill>
        ))}
      </AbsoluteFill>
      {/* Warm documentary grade + edge falloff. */}
      <AbsoluteFill style={{ background: "rgba(255,214,160,0.10)", mixBlendMode: "multiply" }} />
      {night > 0 ? <AbsoluteFill style={{ background: `rgba(12,20,50,${0.75 * night})`, mixBlendMode: "multiply" }} /> : null}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
      <PaperOverlay opacity={paper} />
      {hud ? (
        <>
          <div style={{ position: "absolute", left: 56, top: 50, padding: "10px 16px", background: "rgba(20,16,12,0.62)", borderLeft: `4px solid ${colors.gold}`, fontFamily: fonts.type, fontSize: 24, letterSpacing: 2, color: "rgba(246,239,226,0.9)", lineHeight: 1.45 }}>
            <div>{fmtCoord(cam.lat, "N", "S")}  ·  {fmtCoord(cam.lon, "E", "W")}</div>
            <div style={{ color: colors.gold }}>VIEW {km >= 100 ? Math.round(km / 10) * 10 : km.toFixed(km < 10 ? 1 : 0)} KM ACROSS</div>
          </div>
          <div style={{ position: "absolute", left: 60, bottom: 34, fontFamily: fonts.type, fontSize: 17, color: "rgba(246,239,226,0.6)", textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
            {SAT_CREDIT}
          </div>
        </>
      ) : null}
      {overlay ? <AbsoluteFill>{overlay(project, cam)}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

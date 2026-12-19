import React, { useMemo } from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useVideoConfig } from "remotion";
import relief from "../data/relief.json";
import landMed from "../data/land_med.json";
import landLevant from "../data/land_levant.json";
import lakes from "../data/lakes.json";
import jordan from "../data/jordan.json";
import { Camera, makeProjector, mx, my, pathFor, Projector } from "../lib/geo";
import { colors } from "../theme";
import { PaperOverlay } from "./FilmLook";

type FC = { features: { geometry: { type: string; coordinates: unknown } }[] };
const geoms = (fc: unknown) => (fc as FC).features.map((x) => x.geometry).filter(Boolean);
const MED = geoms(landMed);
const LEVANT = geoms(landLevant);
const LAKES = geoms(lakes);
const JORDAN = geoms(jordan);

// Each raster fades in over the one below as the camera zooms in.
const FADE: Record<string, [number, number]> = {
  med_z6: [-99, -98],
  levant_z8: [6.6, 7.2],
  judea_z10: [9.0, 9.6],
  jerusalem_z12: [11.0, 11.6],
  city_z15: [13.6, 14.4],
};

const ReliefLayer: React.FC<{ cam: Camera; w: number; h: number }> = ({ cam, w, h }) => {
  const size = 256 * Math.pow(2, cam.zoom);
  const layers = relief.map((r, i) => {
    const n = Math.pow(2, r.z);
    // Raster corners in screen space (mercator rasters are linear in unit space).
    const left = w / 2 + (r.x0 / n - mx(cam.lon)) * size;
    const top = h / 2 + (r.y0 / n - my(cam.lat)) * size;
    const width = (r.w / 256 / n) * size;
    const height = (r.h / 256 / n) * size;
    const [a, b] = FADE[r.name] ?? [r.z - 1.4, r.z - 0.6];
    const opacity = i === 0 ? 1 : interpolate(cam.zoom, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return { r, i, left, top, width, height, opacity };
  });
  // Skip any layer fully hidden under an opaque layer above it that covers the
  // viewport (saves decoding huge upscaled rasters).
  const covers = (l: (typeof layers)[number]) =>
    l.opacity >= 1 && l.left <= -40 && l.top <= -40 && l.left + l.width >= w + 40 && l.top + l.height >= h + 40;
  const topCover = layers.reduce((acc, l, i) => (covers(l) ? i : acc), 0);
  // Feather the edges of detail rasters so they blend into the layer beneath.
  const feather =
    "linear-gradient(to right, transparent 0, #000 6%, #000 94%, transparent 100%), linear-gradient(to bottom, transparent 0, #000 6%, #000 94%, transparent 100%)";
  return (
    <>
      {layers.map(({ r, i, left, top, width, height, opacity }) => {
        const offscreen = left > w || top > h || left + width < 0 || top + height < 0;
        if (opacity <= 0 || i < topCover || offscreen) return null;
        return (
          <Img
            key={r.name}
            src={staticFile(r.file)}
            style={{
              position: "absolute", left, top, width, height, opacity,
              maskImage: i === 0 ? undefined : feather,
              maskComposite: "intersect",
              WebkitMaskImage: i === 0 ? undefined : feather,
              WebkitMaskComposite: "source-in",
            }}
          />
        );
      })}
    </>
  );
};

export type MapOverlay = (project: Projector, cam: Camera) => React.ReactNode;

export const PaperMap: React.FC<{
  cam: Camera;
  overlay?: MapOverlay;
  paper?: number;
  tint?: string;
}> = ({ cam, overlay, paper = 0.5, tint }) => {
  const { width, height } = useVideoConfig();
  const project = makeProjector(cam, width, height);
  const detailed = cam.zoom > 7.2;
  const coast = useMemo(
    () => pathFor(detailed ? LEVANT : MED, project, true, detailed ? 0.8 : 0.6),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cam.lon, cam.lat, cam.zoom, detailed],
  );
  const lakePath = pathFor(LAKES, project, true);
  const river = pathFor(JORDAN, project, false);
  const coastW = interpolate(cam.zoom, [5, 9, 12], [1.4, 2.4, 3.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#a9b9b3", overflow: "hidden" }}>
      <ReliefLayer cam={cam} w={width} h={height} />
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <path d={coast} fill="none" stroke={colors.inkSoft} strokeOpacity={0.75} strokeWidth={coastW} strokeLinejoin="round" />
        {cam.zoom > 7 ? (
          <>
            <path d={lakePath} fill="none" stroke={colors.inkSoft} strokeOpacity={0.6} strokeWidth={coastW * 0.8} />
            <path d={river} fill="none" stroke={colors.water} strokeOpacity={0.85} strokeWidth={interpolate(cam.zoom, [7, 12], [1.6, 4.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} strokeLinecap="round" />
          </>
        ) : null}
      </svg>
      {tint ? <AbsoluteFill style={{ backgroundColor: tint, mixBlendMode: "multiply" }} /> : null}
      <PaperOverlay opacity={paper} />
      {overlay ? <AbsoluteFill>{overlay(project, cam)}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

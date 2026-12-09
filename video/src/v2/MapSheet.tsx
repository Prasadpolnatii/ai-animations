/**
 * Four reference maps in the flat editorial style, for sign-off (and reused by the chapters).
 * Badges hold real museum photos only.
 */
import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { assets } from "../data";
import { MapFlat } from "./MapFlat";

export const MAP_JORDAN = (o = 0) => (
  <MapFlat
    cams={[{ f: 0, lon: 37.6, lat: 30.9, zoom: 2.75 }, { f: 120, lon: 37.3, lat: 31.0, zoom: 2.95 }]}
    regions={[{ name: "Jordan", inF: o + 8 }]}
    title={{ title: "Jordan (modern border)", sub: "Dhiban · Dead Sea", tag: "Modern border", inF: o }}
    labels={[
      { text: "Jordan", lon: 36.6, lat: 30.75, inF: o + 30, size: 46 },
      { text: "Syria", lon: 37.6, lat: 33.6, inF: o + 20, kind: "country" },
      { text: "Iraq", lon: 41.2, lat: 32.6, inF: o + 20, kind: "country" },
      { text: "Saudi Arabia", lon: 39.2, lat: 29.6, inF: o + 20, kind: "country" },
      { text: "Israel", lon: 34.85, lat: 31.15, inF: o + 20, kind: "country", size: 24 },
      { text: "Amman", lon: 35.93, lat: 31.95, inF: o + 36, kind: "city" },
      { text: "Dhiban", lon: 35.776, lat: 31.501, inF: o + 42, kind: "city", sub: "(ancient Dibon)" },
      { text: "Dead\nSea", lon: 35.48, lat: 31.3, inF: o + 26, kind: "water", size: 20, anchor: "end" },
      { text: "Jordan River", lon: 35.55, lat: 32.25, inF: o + 26, kind: "river", rotate: -82, size: 18 },
    ]}
    caption="Map: Natural Earth vectors & relief (public domain) · modern borders"
  />
);

export const MAP_ISRAEL_MOAB = (o = 0) => (
  <MapFlat
    cams={[{ f: 0, lon: 35.75, lat: 31.85, zoom: 5.6 }, { f: 120, lon: 35.7, lat: 31.8, zoom: 5.9 }]}
    regions={[
      { region: "israel", role: "secondary", inF: o + 4 },
      { region: "judah", role: "secondary", inF: o + 8 },
      { region: "moab", role: "primary", inF: o + 14 },
    ]}
    title={{ title: "Kingdom of Israel vs. Kingdom of Moab", sub: "Iron Age southern Levant · c. 840 BC", inF: o }}
    labels={[
      { text: "Kingdom\nof Israel", lon: 35.2, lat: 32.42, inF: o + 24, size: 34 },
      { text: "Kingdom\nof Judah", lon: 35.03, lat: 31.32, inF: o + 28, size: 30 },
      { text: "Kingdom\nof Moab", lon: 35.9, lat: 31.22, inF: o + 30, size: 34 },
      { text: "Samaria", lon: 35.19, lat: 32.28, inF: o + 36, kind: "capital" },
      { text: "Jerusalem", lon: 35.23, lat: 31.78, inF: o + 38, kind: "city", anchor: "end" },
      { text: "Dhiban", lon: 35.776, lat: 31.501, inF: o + 40, kind: "capital", sub: "(capital)" },
      { text: "Dead\nSea", lon: 35.47, lat: 31.45, inF: o + 30, kind: "water", size: 20, anchor: "end" },
      { text: "Sea of Galilee", lon: 35.62, lat: 32.95, inF: o + 30, kind: "water", size: 18, anchor: "start" },
      { text: "Jordan River", lon: 35.6, lat: 32.25, inF: o + 30, kind: "river", rotate: -84, size: 17 },
    ]}
    routes={[{ pts: [[35.19, 32.28], [35.25, 31.2], [35.55, 30.95], [35.85, 31.25]], inF: o + 50, dur: 50, bend: 0.12 }]}
    badge={{ src: assets["mesha_full"].src, title: "Mesha Stele", sub: "Moab · c. 840 BC · Louvre", inF: o + 56, credit: assets["mesha_full"].credit }}
  />
);

export const MAP_ARAM_ISRAEL = (o = 0) => (
  <MapFlat
    cams={[{ f: 0, lon: 36.0, lat: 33.0, zoom: 4.6 }, { f: 120, lon: 36.05, lat: 33.0, zoom: 4.85 }]}
    regions={[
      { region: "israel", role: "secondary", inF: o + 4 },
      { region: "aram", role: "primary", inF: o + 12 },
    ]}
    title={{ title: "Aram-Damascus vs. Kingdom of Israel", sub: "Northern Levant · 9th century BC", tag: "Northern Levant", inF: o }}
    labels={[
      { text: "Kingdom of\nAram-Damascus", lon: 36.55, lat: 33.85, inF: o + 26, size: 34 },
      { text: "Kingdom\nof Israel", lon: 35.05, lat: 32.45, inF: o + 28, size: 30 },
      { text: "Damascus", lon: 36.29, lat: 33.51, inF: o + 34, kind: "capital" },
      { text: "Samaria", lon: 35.19, lat: 32.28, inF: o + 36, kind: "city", anchor: "end" },
      { text: "Dan", lon: 35.65, lat: 33.25, inF: o + 38, kind: "city" },
      { text: "Sea of\nGalilee", lon: 35.42, lat: 32.85, inF: o + 30, kind: "water", size: 17, anchor: "end" },
      { text: "Jordan River", lon: 35.6, lat: 32.45, inF: o + 30, kind: "river", rotate: -84, size: 16 },
      { text: "To Assyria", lon: 38.0, lat: 34.95, inF: o + 70, kind: "water", size: 20 },
    ]}
    routes={[
      { pts: [[36.29, 33.51], [35.75, 33.0], [35.3, 32.4]], inF: o + 44, dur: 40, bend: 0.15 },
      { pts: [[36.9, 34.2], [38.3, 35.1]], inF: o + 60, dur: 26, bend: -0.1 },
    ]}
    badge={{ src: assets["teldan_stele"].src, title: "Tel Dan Stele", sub: "Attributed to Hazael", inF: o + 56, credit: assets["teldan_stele"].credit }}
  />
);

export const MAP_JUDAH_BABYLON = (o = 0) => (
  <MapFlat
    cams={[{ f: 0, lon: 39.6, lat: 32.6, zoom: 1.95 }, { f: 120, lon: 39.8, lat: 32.5, zoom: 2.05 }]}
    regions={[
      { region: "judah", role: "primary", inF: o + 4 },
      { region: "babylonia", role: "primary", inF: o + 12 },
    ]}
    title={{ title: "Kingdom of Judah → Babylonia", sub: "The Babylonian conquest & exile · Jerusalem, Babylon, Euphrates", inF: o }}
    labels={[
      { text: "Neo-Babylonian\nEmpire", lon: 46.2, lat: 31.9, inF: o + 28, size: 32 },
      { text: "Kingdom\nof Judah", lon: 34.2, lat: 31.9, inF: o + 26, size: 24, anchor: "end" },
      { text: "Jerusalem", lon: 35.23, lat: 31.78, inF: o + 30, kind: "city" },
      { text: "Babylon", lon: 44.42, lat: 32.54, inF: o + 34, kind: "capital" },
      { text: "Euphrates River", lon: 40.6, lat: 35.0, inF: o + 30, kind: "river", rotate: 34, size: 18 },
      { text: "Tigris River", lon: 43.9, lat: 34.7, inF: o + 30, kind: "river", rotate: 58, size: 18 },
      { text: "Persian Gulf", lon: 50.2, lat: 27.9, inF: o + 30, kind: "sea", size: 20 },
      { text: "Mediterranean Sea", lon: 32.0, lat: 33.6, inF: o + 30, kind: "sea", size: 22 },
      { text: "Exile route", lon: 39.2, lat: 36.0, inF: o + 80, kind: "water", size: 20 },
    ]}
    routes={[{ pts: [[35.23, 31.78], [36.4, 34.3], [38.3, 36.4], [41.3, 34.6], [44.42, 32.54]], inF: o + 44, dur: 60, bend: 0.06 }]}
    badge={{ src: assets["jehoiachin"].src, title: "Jehoiachin ration tablet", sub: "Babylon · c. 592 BC", inF: o + 56, x: 1620, y: 300, credit: assets["jehoiachin"].credit }}
  />
);

export const MapSheet: React.FC = () => (
  <AbsoluteFill>
    {[MAP_JORDAN, MAP_ISRAEL_MOAB, MAP_ARAM_ISRAEL, MAP_JUDAH_BABYLON].map((M, i) => (
      <Sequence key={i} from={i * 120} durationInFrames={120}>
        {M(0)}
      </Sequence>
    ))}
  </AbsoluteFill>
);

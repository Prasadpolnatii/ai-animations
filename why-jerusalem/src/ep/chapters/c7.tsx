import React from "react";
import { AbsoluteFill } from "remotion";
import { colors, fonts } from "../../theme";
import { ChapterDef } from "../Chapter";
import { Kinetic, LowerThird, QuoteShot, TimelineShot } from "../shots/Graphics";
import { GlobeShot } from "../shots/GlobeShot";
import { MapShot } from "../shots/MapShot";
import { PhotoShot } from "../shots/PhotoShot";
import { TerrainShot } from "../shots/TerrainShot";
import { ARCHELAUS, GALILEE, PEREA, PHILIP } from "./c1";
import { ROADS_OUT, WALLS } from "../geoData";
import { LonLat } from "../../lib/geo";
import { useT } from "../shot";
import { B, W, prog } from "../time";

const s = (id: string, lead = 0.3) => B(id).start - lead;

const J: LonLat = [35.2316, 31.7781];
const PENTECOST: { p: LonLat; label: string; word: string }[] = [
  { p: [53.5, 36.5], label: "PARTHIA", word: "Parthians" },
  { p: [48.5, 34.8], label: "MEDIA", word: "Medes" },
  { p: [48.6, 31.6], label: "ELAM", word: "Elamites" },
  { p: [44.4, 33.3], label: "MESOPOTAMIA", word: "Mesopotamia" },
  { p: [31.2, 30.0], label: "EGYPT", word: "Egypt" },
  { p: [21.85, 32.82], label: "LIBYA", word: "Libya" },
  { p: [24.9, 35.2], label: "CRETE", word: "Crete" },
  { p: [38.5, 27.5], label: "ARABIA", word: "Arabia" },
  { p: [12.5, 41.9], label: "ROME", word: "Rome" },
];
const OUTWARD: { p: LonLat; label: string; word: string }[] = [
  { p: [36.16, 36.2], label: "ANTIOCH", word: "Antioch" },
  { p: [32.5, 39.2], label: "ASIA MINOR", word: "Asia" },
  { p: [22.4, 39.4], label: "GREECE", word: "Greece" },
  { p: [12.5, 41.9], label: "ROME", word: "Rome" },
];
// Paul's journeys (very simplified legs).
const PAUL: [LonLat, LonLat][] = [
  [[36.16, 36.2], [33.0, 35.1]], [[33.0, 35.1], [31.3, 37.8]], [[31.3, 37.8], [27.34, 37.94]],
  [[27.34, 37.94], [22.94, 40.64]], [[22.94, 40.64], [23.73, 37.98]], [[23.73, 37.98], [22.88, 37.9]],
  [[22.88, 37.9], [35.2316, 31.7781]], [[34.89, 32.5], [24.0, 35.0]], [[24.0, 35.0], [14.5, 35.9]], [[14.5, 35.9], [12.5, 41.9]],
];

/** Quick montage card used in the "every part was shaped by the land" beat. */
const Montage: React.FC = () => {
  const t = useT();
  const items = [
    { w: "bridge", text: "THE LAND BRIDGE", img: "img/pc_jezreel.jpg" },
    { w: "split", text: "THE SPLIT KINGDOM", img: "img/pc_tiberias.jpg" },
    { w: "climb", text: "THE CLIMB FROM JERICHO", img: "img/pc_wadi_kelt.jpg" },
    { w: "fortress", text: "THE FORTRESS OVER THE TEMPLE", img: "img/pc_antonia.jpg" },
    { w: "road", text: "THE ROAD OUTSIDE THE WALL", img: "img/pc_damascus_gate.jpg" },
  ].map((x) => ({ ...x, at: W("c7_12", x.w) - 0.25 }));
  let cur = -1;
  items.forEach((x, i) => { if (t >= x.at) cur = i; });
  if (cur < 0) {
    return (
      <AbsoluteFill style={{ background: colors.ink, alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 96, color: colors.paper, opacity: prog(t, B("c7_12").start, 0.5) }}>SHAPED BY THE LAND</div>
      </AbsoluteFill>
    );
  }
  const it = items[cur];
  return (
    <PhotoShot key={cur} src={it.img} layout="print" grade="warm" zoom={[1.0, 1.04]}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 90 }}>
        <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 92, color: colors.paper, textShadow: "0 6px 24px #000", scale: String(1.15 - 0.15 * prog(t, it.at, 0.35)) }}>{it.text}</div>
        <div style={{ fontFamily: fonts.label, fontSize: 30, letterSpacing: 8, color: colors.gold, marginTop: 10 }}>{cur + 1} / 5</div>
      </AbsoluteFill>
    </PhotoShot>
  );
};

const LabelChip: React.FC<{ at: number; text: string; i: number }> = ({ at, text, i }) => {
  const t = useT();
  const v = prog(t, at, 0.3);
  if (v <= 0) return null;
  return (
    <div style={{ position: "absolute", right: 90, top: 200 + i * 66, opacity: v, translate: `${(1 - v) * 40}px 0`, fontFamily: fonts.label, fontWeight: 600, fontSize: 36, letterSpacing: 5, color: colors.paper, textShadow: "0 2px 10px #000" }}>
      <span style={{ color: "#ffb347", marginRight: 14 }}>●</span>
      {text}
    </div>
  );
};

const EndCard: React.FC = () => {
  const t = useT();
  const a = W("c7_16", "Next");
  const sub = W("c7_16", "Subscribe");
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #2a2118 0%, #0b0a09 75%)", alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontFamily: fonts.label, fontSize: 34, letterSpacing: 12, color: colors.gold, opacity: prog(t, a, 0.5) }}>NEXT EPISODE</div>
      <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 128, color: colors.paper, marginTop: 16, opacity: prog(t, a + 0.3, 0.6), translate: `0 ${(1 - prog(t, a + 0.3, 0.6)) * 30}px` }}>THE ROAD TO ROME</div>
      <div style={{ width: 520 * prog(t, a + 0.8, 0.8), height: 4, background: colors.red, marginTop: 26 }} />
      <div
        style={{
          marginTop: 70, padding: "22px 60px", borderRadius: 12, background: colors.red, color: "#fff", fontFamily: fonts.label, fontWeight: 700,
          fontSize: 48, letterSpacing: 6, opacity: prog(t, sub, 0.3), scale: String(0.8 + 0.2 * prog(t, sub, 0.4)),
        }}
      >
        SUBSCRIBE
      </div>
    </AbsoluteFill>
  );
};

export const C7: ChapterDef = {
  id: "c7",
  kicker: "THE ANSWER",
  shots: [
    {
      from: s("c7_01", 0.5),
      enter: "burn",
      el: (
        <PhotoShot
          src="img/holywomen_badalocchio.jpg"
          grade="warm"
          focus={[0.5, 0.4]}
          zoom={[1.0, 1.08]}
          tag={{ text: "THE HOLY WOMEN AT THE TOMB", sub: "Sisto Badalocchio, c. 1610s · The Met" }}
          title={{ text: "EMPTY", sub: "the third day, at dawn", at: W("c7_01", "empty"), out: W("c7_01", "disciples") - 0.1, size: 180 }}
        >
          <LowerThird at={W("c7_01", "alive")} text="“WE HAVE SEEN HIM”" sub="what the disciples began to say" />
        </PhotoShot>
      ),
    },
    {
      from: s("c7_02", 0.3),
      enter: "flash",
      el: (
        <Kinetic
          tone="paper"
          items={[
            { at: W("c7_02", "test"), text: "HISTORIANS CAN'T TEST IT", size: 86, y: 340, strike: W("c7_02", "trace") - 0.1 },
            { at: W("c7_02", "trace"), text: "THEY CAN TRACE IT", size: 110, y: 520, color: colors.red },
            { at: W("c7_02", "map"), text: "…on the map.", size: 70, y: 700, font: "hand", style: "rise" },
          ]}
        />
      ),
    },
    {
      from: s("c7_03", 0.4),
      enter: "zoom",
      el: (
        <GlobeShot
          keys={[
            { t: s("c7_03", 0.4), lon: 35.2, lat: 31.8, dist: 1.9 },
            { t: W("c7_03", "Parthians"), lon: 38, lat: 33, dist: 2.7 },
            { t: W("c7_03", "Libya"), lon: 30, lat: 33, dist: 2.9 },
            { t: B("c7_04").end, lon: 30, lat: 35, dist: 3.1 },
          ]}
          dots={[{ at: s("c7_03", 0), p: J, label: "JERUSALEM", color: colors.gold }]}
          arcs={PENTECOST.map((x) => ({ at: W("c7_03", x.word, x.word === "Rome" ? 0 : 0), dur: 1.1, from: x.p, to: J, color: "#ffb347", height: 0.06, label: undefined }))}
          title={{ text: "PENTECOST", sub: "Acts 2:9–11 · fifty days later", at: W("c7_03", "Pentecost") }}
        >
          {PENTECOST.map((x, i) => (
            <LabelChip key={i} at={W("c7_03", x.word)} text={x.label} i={i} />
          ))}
          <LowerThird at={W("c7_04", "crossroads", 1)} text="A CROSSROADS FOR AN IDEA" sub="the same geography, a new traffic" />
        </GlobeShot>
      ),
    },
    {
      from: s("c7_05", 0.35),
      enter: "whip",
      el: (
        <GlobeShot
          keys={[
            { t: s("c7_05", 0.35), lon: 30, lat: 35, dist: 3.0 },
            { t: W("c7_05", "Rome"), lon: 24, lat: 37, dist: 2.9 },
            { t: B("c7_06").end, lon: 24, lat: 37, dist: 2.6 },
          ]}
          dots={[{ at: s("c7_05", 0), p: J, label: "JERUSALEM", color: colors.gold, side: "left" }]}
          arcs={[
            ...OUTWARD.map((x) => ({ at: W("c7_05", x.word), dur: 1.3, from: J, to: x.p, color: "#ff6b4a", height: 0.07, label: x.label })),
            ...PAUL.map(([a, b], i) => ({ at: W("c7_06", "journeys") + i * 0.32, dur: 0.6, from: a, to: b, color: colors.gold, height: 0.03, width: 0.5 })),
          ]}
          title={{ text: "THE ROADS OUT", sub: "Roman roads & sea lanes", at: s("c7_05", 0) }}
        >
          <LowerThird at={W("c7_06", "Paul")} text="PAUL OF TARSUS" sub="from opponent to its greatest traveler" />
        </GlobeShot>
      ),
    },
    {
      from: s("c7_07", 0.3),
      enter: "tear",
      el: (
        <QuoteShot
          beat="c7_07"
          text="…this deadly superstition, checked for a moment, broke out again, not only in Judea, but even in Rome."
          source="TACITUS · ANNALS 15.44 · c. AD 116"
          highlight={["Judea,", "Rome."]}
          tone="paper"
          size={70}
        />
      ),
    },
    {
      from: s("c7_08", 0.4),
      enter: "flash",
      el: <Kinetic tone="dark" items={[{ at: W("c7_08", "Why"), text: "WHY JERUSALEM?", size: 190, y: 540, font: "display" }]} />,
    },
    {
      from: s("c7_09", 0.3),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c7_09", 0.3), lon: 35.4, lat: 32.0, zoom: 7.6 },
            { t: B("c7_09").end, lon: 35.3, lat: 31.9, zoom: 8.0 },
          ]}
          routes={[
            { at: W("c7_09", "filled"), dur: 1.6, pts: ["nazareth", "jericho", "jerusalem"], color: colors.red, sfx: null },
            { at: W("c7_09", "filled") + 0.2, dur: 1.6, pts: ["caesarea", "jerusalem"], color: colors.red, sfx: null },
            { at: W("c7_09", "filled") + 0.4, dur: 1.6, pts: [[34.5, 31.0], "jerusalem"], color: colors.red, sfx: null },
            { at: W("c7_09", "filled") + 0.6, dur: 1.6, pts: [[36.2, 32.6], "jerusalem"], color: colors.red, sfx: null },
          ]}
          pins={[{ at: s("c7_09", 0), p: "jerusalem", label: "JERUSALEM", side: "right" }]}
        >
          <LowerThird at={W("c7_09", "Why")} text="1 · WHY PASSOVER?" sub="pilgrims + hopes of liberation" />
        </MapShot>
      ),
    },
    {
      from: s("c7_10", 0.3),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c7_10", 0.3), lon: 35.6, lat: 32.1, zoom: 8.6 },
            { t: B("c7_10").end, lon: 35.5, lat: 32.0, zoom: 8.75 },
          ]}
          areas={[
            { at: W("c7_10", "split"), poly: GALILEE, fill: "rgba(47,111,95,0.25)", stroke: "#2f6f5f", label: "ANTIPAS" },
            { at: W("c7_10", "split") + 0.1, poly: PEREA, fill: "rgba(47,111,95,0.25)", stroke: "#2f6f5f" },
            { at: W("c7_10", "split") + 0.2, poly: PHILIP, fill: "rgba(90,90,140,0.22)", stroke: "#5a5a8c", label: "PHILIP" },
            { at: W("c7_10", "Judea"), poly: ARCHELAUS, fill: "rgba(170,40,30,0.30)", stroke: colors.red, label: "ROME (DIRECT)", hatch: true },
          ]}
          pins={[{ at: W("c7_10", "Jerusalem"), p: "jerusalem", label: "ONLY ROME COULD CRUCIFY", side: "left", color: colors.red }]}
        >
          <LowerThird at={W("c7_10", "Why")} text="2 · WHY PILATE?" sub="Judea ruled directly by Rome" />
        </MapShot>
      ),
    },
    {
      from: s("c7_11", 0.3),
      enter: "zoom",
      el: (
        <TerrainShot
          region="jerusalem"
          mood="dusk"
          keys={[
            { t: s("c7_11", 0.3), target: "golgotha", dist: 1.6, az: 70, el: 22 },
            { t: B("c7_11").end + 0.5, target: "golgotha", dist: 0.9, az: 50, el: 17 },
          ]}
          fog={[3, 14]}
          routes={ROADS_OUT.map((r, i) => ({ at: W("c7_11", "roads") + i * 0.25, dur: 1.2, pts: r, color: colors.paper, width: 6, lift: 0.02 }))}
          areas={[{ at: W("c7_11", "walls"), poly: WALLS, fill: "rgba(0,0,0,0)", stroke: colors.paper }]}
          beacons={[{ at: W("c7_11", "hill"), p: "golgotha", color: "#ff5a3c", height: 0.5, width: 0.45 }]}
        >
          <LowerThird at={W("c7_11", "Why")} text="3 · WHY THIS HILL?" sub="beside the road · outside the wall · seen by all" />
        </TerrainShot>
      ),
    },
    { from: s("c7_12", 0.3), enter: "flash", el: <Montage /> },
    {
      from: s("c7_13", 0.35),
      enter: "tear",
      el: (
        <TimelineShot
          title="FROM A CROSS TO A THRONE"
          keys={[
            { t: s("c7_13", 0.35), center: 60, span: 80 },
            { t: W("c7_13", "Constantine"), center: 330, span: 90 },
            { t: B("c7_13").end, center: 330, span: 80 },
          ]}
          events={[
            { year: 30, at: s("c7_13", 0), label: "Crucifixion", sub: "Jerusalem, c. AD 30", color: colors.red, up: true },
            { year: 312, at: W("c7_13", "twelve"), label: "Constantine", sub: "battle of the Milvian Bridge", up: true },
            { year: 313, at: W("c7_13", "Within"), label: "Edict of Milan", sub: "freedom to worship", up: false },
            { year: 380, at: W("c7_13", "official"), label: "State religion", sub: "Edict of Thessalonica", color: colors.gold, up: true },
          ]}
        />
      ),
    },
    {
      from: s("c7_14", 0.3),
      enter: "fade",
      el: (
        <Kinetic
          tone="dark"
          bg="img/tiberius_raimondi.jpg"
          items={[
            { at: W("c7_14", "empire"), text: "THE EMPIRE THAT CRUCIFIED HIM", size: 84, y: 420 },
            { at: W("c7_14", "bowed"), text: "BOWED TO HIS NAME.", size: 120, y: 580, color: colors.gold },
          ]}
        />
      ),
    },
    {
      from: s("c7_15", 0.4),
      enter: "fade",
      el: (
        <TerrainShot
          region="jerusalem"
          mood="dusk"
          keys={[
            { t: s("c7_15", 0.4), target: "golgotha", dist: 1.0, az: 250, el: 16, fov: 34 },
            { t: B("c7_15").end + 2, target: "golgotha", dist: 2.6, az: 228, el: 20, fov: 36 },
          ]}
          spin={0.2}
          fog={[3, 16]}
          beacons={[{ at: W("c7_15", "hill"), p: "golgotha", color: "#ffd27a", height: 0.6, width: 0.45 }]}
          labels={[{ at: W("c7_15", "Jerusalem"), p: "templeMount", text: "JERUSALEM", size: 40 }]}
        />
      ),
    },
    {
      from: s("c7_16", 0.3),
      enter: "fade",
      el: <EndCard />,
    },
  ],
};

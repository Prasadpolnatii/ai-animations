import React from "react";
import { colors } from "../../theme";
import { Projector } from "../../lib/geo";
import { ChapterDef } from "../Chapter";
import { Evidence } from "../shots/Evidence";
import { Kinetic, LowerThird, QuoteShot } from "../shots/Graphics";
import { MapShot } from "../shots/MapShot";
import { PhotoShot } from "../shots/PhotoShot";
import { Hud, TerrainShot } from "../shots/TerrainShot";
import { QUARRY, R_PILATE_TO_GOLGOTHA, ROADS_OUT, TEMPLE_PLATFORM, THIRD_WALL, VIA_DOLOROSA, WALLS } from "../geoData";
import { Cue } from "../shot";
import { B, W, prog } from "../time";
import { useT } from "../shot";

const s = (id: string, lead = 0.3) => B(id).start - lead;

const path = (project: Projector, pts: [number, number][], close = false) =>
  pts.map((p, i) => `${i ? "L" : "M"}${project(p).join(",")}`).join("") + (close ? "Z" : "");

// Today's Ottoman walls (1530s), simplified rectangle-ish course of the Old City.
const OTTOMAN: [number, number][] = [
  [35.2257, 31.7768], [35.2265, 31.7816], [35.2302, 31.7818], [35.2345, 31.7822], [35.2372, 31.7807],
  [35.2373, 31.7762], [35.2350, 31.7742], [35.2300, 31.7722], [35.2268, 31.7734], [35.2257, 31.7768],
];

/** Wall layers drawn under the city maps of this chapter. */
const WallLayers: React.FC<{ project: Projector; first?: number; ottoman?: number; third?: number; quarry?: number }> = ({ project, first = 1, ottoman = 0, third = 0, quarry = 0 }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
    <path d={path(project, TEMPLE_PLATFORM, true)} fill="rgba(201,154,46,0.22)" stroke={colors.gold} strokeWidth={3} />
    {quarry > 0 ? <path d={path(project, QUARRY, true)} fill="rgba(120,90,60,0.35)" stroke={colors.inkSoft} strokeWidth={3} strokeDasharray="6 6" opacity={quarry} /> : null}
    <path d={path(project, WALLS)} fill="none" stroke={colors.ink} strokeWidth={7} strokeDasharray="2 8" strokeLinecap="round" opacity={first} />
    {ottoman > 0 ? (
      <path d={path(project, OTTOMAN)} fill="none" stroke="#2f5f8f" strokeWidth={8} strokeDasharray={`${2400 * ottoman} 2400`} opacity={0.85} />
    ) : null}
    {third > 0 ? <path d={path(project, THIRD_WALL)} fill="none" stroke={colors.red} strokeWidth={7} strokeDasharray={`${1800 * third} 1800`} /> : null}
  </svg>
);

/** Ottoman walls drawing on from t0, third wall from t1, quarry from t2 (chapter seconds). */
const WallsOverTime: React.FC<{ project: Projector; ottomanAt?: number; thirdAt?: number; quarryAt?: number; firstOut?: number }> = ({ project, ottomanAt, thirdAt, quarryAt, firstOut }) => {
  const t = useT();
  return (
    <WallLayers
      project={project}
      first={firstOut ? 1 - 0.6 * prog(t, firstOut, 0.6) : 1}
      ottoman={ottomanAt !== undefined ? prog(t, ottomanAt, 2.2) : 0}
      third={thirdAt !== undefined ? prog(t, thirdAt, 2.0) : 0}
      quarry={quarryAt !== undefined ? prog(t, quarryAt, 0.6) : 0}
    />
  );
};

export const C6: ChapterDef = {
  id: "c6",
  kicker: "FRIDAY · OUTSIDE THE WALLS",
  shots: [
    {
      from: s("c6_01", 0.5),
      enter: "burn",
      el: (
        <TerrainShot
          region="jerusalem"
          mood="day"
          keys={[
            { t: s("c6_01", 0.5), target: "golgotha", dist: 3.0, az: 120, el: 42 },
            { t: B("c6_02").end + 0.5, target: "golgotha", dist: 1.9, az: 105, el: 30 },
          ]}
          spin={0.3}
          areas={[{ at: s("c6_01", 0.2), poly: WALLS, fill: "rgba(59,49,40,0.18)", stroke: colors.ink }, { at: s("c6_01", 0.2), poly: TEMPLE_PLATFORM, fill: "rgba(201,154,46,0.35)", stroke: "#f2c55c" }]}
          routes={ROADS_OUT.map((r, i) => ({ at: W("c6_01", "roads") + i * 0.3, dur: 1.4, pts: r, color: colors.paper, width: 6, lift: 0.02 }))}
          labels={[{ at: W("c6_01", "walls"), p: [35.2285, 31.7772], text: "city wall", size: 28, italic: true }]}
          beacons={[{ at: W("c6_02", "Golgotha"), p: "golgotha", color: "#ff5a3c", height: 0.5, width: 0.45 }]}
          pins={[{ at: W("c6_02", "Golgotha") + 0.2, p: "golgotha", label: "GOLGOTHA", sub: "outside the city, but close", side: "left" }]}
        >
          <Hud label="RULE" value="BESIDE A BUSY ROAD" at={W("c6_01", "busy")} corner="tr" />
        </TerrainShot>
      ),
    },
    {
      from: W("c6_02", "Aramaic") - 0.3,
      enter: "flash",
      el: (
        <Kinetic
          tone="dark"
          items={[
            { at: W("c6_02", "Aramaic"), text: "GOLGOTHA", size: 170, y: 380 },
            { at: W("c6_02", "Aramaic") + 0.4, text: "גולגלתא", size: 110, y: 560, color: colors.gold, style: "rise" },
            { at: W("c6_02", "skull"), text: "“THE PLACE OF THE SKULL”", size: 64, y: 720, style: "type", font: "type" },
          ]}
        />
      ),
    },
    {
      from: s("c6_03", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/cross_elgreco.jpg"
          layout="right"
          grade="warm"
          focus={[0.5, 0.3]}
          tag={{ text: "CHRIST CARRYING THE CROSS", sub: "El Greco, c. 1580 · The Met" }}
          panel={
            <Kinetic
              shake={false}
              items={[
                { at: W("c6_03", "crossbeam"), text: "THE CROSSBEAM", size: 74, x: 420, y: 300, color: colors.gold },
                { at: W("c6_03", "passerby"), text: "→ forced on a passerby", size: 50, x: 420, y: 420, font: "hand", style: "rise" },
                { at: W("c6_03", "Simon"), text: "SIMON OF CYRENE", size: 80, x: 420, y: 580 },
                { at: W("c6_03", "Africa"), text: "North Africa · today's Libya", size: 44, x: 420, y: 680, font: "type", style: "type" },
              ]}
            />
          }
        />
      ),
    },
    {
      from: s("c6_04", 0.3),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c6_04", 0.3), lon: 35.2315, lat: 31.778, zoom: 15.9 },
            { t: B("c6_04").end, lon: 35.2305, lat: 31.7775, zoom: 16.15 },
          ]}
          drift={0}
          under={(p) => <WallLayers project={p} />}
          routes={[
            { at: W("c6_04", "Dolorosa"), dur: 2.6, pts: VIA_DOLOROSA, color: "#2f5f8f", width: 9, label: { text: "VIA DOLOROSA (tradition)", dy: -50, size: 38 } },
            { at: W("c6_04", "palace"), dur: 1.6, pts: R_PILATE_TO_GOLGOTHA, color: colors.red, width: 9, label: { text: "if from Herod's palace", dx: -320, dy: 40, size: 38 } },
          ]}
          pins={[
            { at: W("c6_04", "Dolorosa"), p: "antonia", label: "ANTONIA", side: "right", size: 0.7 },
            { at: W("c6_04", "palace"), p: "herodsPalace", label: "HEROD'S PALACE", side: "left", size: 0.8 },
            { at: s("c6_04", 0), p: "golgotha", label: "GOLGOTHA", side: "top", color: colors.red, sfx: null },
          ]}
          notes={[{ at: W("c6_04", "centuries"), p: "antonia", text: "route fixed by tradition, centuries later", dx: -380, dy: -170, size: 44 }]}
        />
      ),
    },
    {
      from: s("c6_05", 0.3),
      enter: "flash",
      el: (
        <Kinetic
          tone="paper"
          items={[
            { at: W("c6_05", "where"), text: "WHERE WAS GOLGOTHA?", size: 110, y: 380 },
            { at: W("c6_05", "two"), text: "TWO CANDIDATES", size: 70, y: 560, color: colors.red, style: "rise" },
          ]}
        />
      ),
    },
    {
      from: s("c6_06", 0.3),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c6_06", 0.3), lon: 35.2315, lat: 31.7785, zoom: 15.3 },
            { t: B("c6_07").end, lon: 35.2298, lat: 31.7785, zoom: 15.85 },
          ]}
          drift={0}
          under={(p) => <WallsOverTime project={p} ottomanAt={W("c6_06", "walls")} quarryAt={W("c6_07", "quarry")} firstOut={W("c6_06", "inside")} thirdAt={W("c6_07", "new")} />}
          pins={[
            { at: W("c6_06", "Sepulchre"), p: "golgotha", label: "HOLY SEPULCHRE", sub: "candidate 1", side: "left", color: colors.red },
          ]}
          notes={[
            { at: W("c6_06", "built"), p: [35.2265, 31.7816], text: "today's walls: 1530s", dx: -80, dy: -80, size: 46, color: "#2f5f8f" },
            { at: W("c6_07", "thirty"), p: [35.2276, 31.7764], text: "the wall in AD 30", dx: -330, dy: 50, size: 46 },
            { at: W("c6_07", "quarry"), p: [35.2296, 31.7792], text: "old quarry · rock-cut tombs", dx: 40, dy: -120, size: 44 },
            { at: W("c6_07", "new"), p: [35.231, 31.7852], text: "c. AD 41–44: new wall", dx: 40, dy: -20, size: 46, color: colors.red },
          ]}
        >
          <LowerThird at={W("c6_07", "outside")} text="OUTSIDE THE WALL" sub="exactly where Rome crucified" out={W("c6_07", "ten") - 0.2} />
        </MapShot>
      ),
    },
    {
      from: s("c6_08", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/pc_gordons_calvary.jpg"
          layout="print"
          grade="warm"
          tag={{ text: "“GORDON'S CALVARY”", sub: "Photochrom, 1890s · Library of Congress" }}
          title={{ text: "THE GARDEN TOMB", sub: "candidate 2 · north of the Damascus Gate", at: W("c6_08", "Garden"), out: W("c6_08", "cliff") - 0.2, size: 120 }}
        >
          <LowerThird at={W("c6_08", "Iron")} text="TOMB DATED: IRON AGE" sub="c. 8th–7th century BC · centuries too early" />
        </PhotoShot>
      ),
    },
    {
      from: s("c6_09", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/pc_holy_sepulchre.jpg"
          layout="print"
          grade="warm"
          tag={{ text: "CHURCH OF THE HOLY SEPULCHRE", sub: "Photochrom, 1890s · Library of Congress" }}
          title={{ text: "SINCE THE 300s", sub: "first church built under Constantine, AD 326–335", at: W("c6_09", "church"), size: 120 }}
        />
      ),
    },
    {
      from: s("c6_10", 0.3),
      enter: "tear",
      el: (
        <QuoteShot
          beat="c6_10"
          text="Jesus of Nazareth, King of the Jews."
          source="JOHN 19:19–20 · THE TITULUS"
          highlight={["King"]}
          tone="paper"
          size={96}
          lang={[
            { at: W("c6_10", "Hebrew"), text: "ישוע הנצרי מלך היהודים" },
            { at: W("c6_10", "Latin"), text: "IESVS NAZARENVS REX IVDAEORVM" },
            { at: W("c6_10", "Greek"), text: "ΙΗΣΟΥΣ Ο ΝΑΖΩΡΑΙΟΣ Ο ΒΑΣΙΛΕΥΣ ΤΩΝ ΙΟΥΔΑΙΩΝ" },
          ]}
        />
      ),
    },
    {
      from: s("c6_11", 0.3),
      enter: "flash",
      el: (
        <Evidence
          kind="heel"
          no={6}
          title="THE HEEL BONE OF YEHOHANAN"
          found="1968 · GIV'AT HA-MIVTAR, JERUSALEM"
          caption="Diagram for illustration · original in the Israel Museum"
          lines={[
            { at: W("c6_11", "skeptics"), text: "doubt: crucified men weren't buried" },
            { at: W("c6_11", "heel"), text: "a right heel bone, in an ossuary" },
            { at: W("c6_11", "Yehohanan"), text: "name on the box: Yehohanan" },
            { at: W("c6_11", "nail"), text: "iron nail still in it · 11.5 cm" },
          ]}
        />
      ),
    },
    {
      from: s("c6_12", 0.25),
      enter: "cut",
      el: (
        <Kinetic
          tone="dark"
          items={[
            { at: W("c6_12", "crucified"), text: "CRUCIFIED", size: 120, y: 400 },
            { at: W("c6_12", "family"), text: "…AND BURIED IN A FAMILY TOMB", size: 70, y: 560, color: colors.gold, style: "rise" },
          ]}
        />
      ),
    },
    {
      from: s("c6_13", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/lamentation_christus.jpg"
          grade="warm"
          focus={[0.5, 0.5]}
          tag={{ text: "THE LAMENTATION", sub: "Petrus Christus, c. 1450 · The Met" }}
          title={{ text: "~3 PM", sub: "Friday", at: W("c6_13", "three"), out: W("c6_13", "Sabbath") - 0.2, size: 170 }}
        >
          <LowerThird at={W("c6_13", "Joseph")} text="JOSEPH OF ARIMATHEA" sub="a wealthy member of the council" />
        </PhotoShot>
      ),
    },
    {
      from: s("c6_14", 0.3),
      enter: "fade",
      el: (
        <PhotoShot src="img/entombment_burnejones.jpg" grade="night" focus={[0.5, 0.45]} zoom={[1.06, 1.0]} tag={{ text: "THE ENTOMBMENT", sub: "Edward Burne-Jones, 1874 · The Met" }}>
          <Cue at={W("c6_14", "rolled")} sfx="boom" vol={0.8} />
        </PhotoShot>
      ),
    },
    {
      from: s("c6_15", 0.3),
      enter: "zoom",
      el: (
        <MapShot
          cam={[
            { t: s("c6_15", 0.3), lon: 35.23, lat: 31.778, zoom: 12.0 },
            { t: B("c6_15").end + 0.4, lon: 25, lat: 36.5, zoom: 5.25 },
          ]}
          drift={0}
          pins={[
            { at: s("c6_15", 0), p: "jerusalem", label: "JERUSALEM", side: "right", size: 0.8, sfx: null },
            { at: W("c6_15", "Rome"), p: "rome", label: "ROME", side: "left" },
          ]}
          notes={[{ at: W("c6_15", "closed"), p: "rome", text: "case closed.", dx: 30, dy: 50, size: 58 }]}
        />
      ),
    },
    {
      from: s("c6_16", 0.3),
      enter: "flash",
      el: (
        <Kinetic
          tone="dark"
          items={[{ at: W("c6_16", "changed"), text: "…CHANGED EVERYTHING.", size: 130, y: 540 }]}
        />
      ),
    },
  ],
};

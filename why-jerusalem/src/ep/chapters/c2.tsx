import { colors } from "../../theme";
import { ChapterDef } from "../Chapter";
import { Evidence } from "../shots/Evidence";
import { Kinetic, LowerThird, QuoteShot } from "../shots/Graphics";
import { MapShot } from "../shots/MapShot";
import { PhotoShot } from "../shots/PhotoShot";
import { Hud, TerrainShot } from "../shots/TerrainShot";
import { B, W } from "../time";
import { ARCHELAUS, GALILEE } from "./c1";

const s = (id: string, lead = 0.3) => B(id).start - lead;

export const C2: ChapterDef = {
  id: "c2",
  kicker: "GALILEE · c. AD 1 – 30",
  shots: [
    {
      from: s("c2_01", 0.5),
      enter: "burn",
      name: "sat-dive-nazareth",
      el: (
        <MapShot
          base="satellite"
          drift={0}
          roll={-0.2}
          cam={[
            { t: s("c2_01", 0.5), lon: 35.3, lat: 32.22, zoom: 9.55 },
            { t: W("c2_01", "north"), lon: 35.3, lat: 32.3, zoom: 9.65 },
            { t: W("c2_01", "Nazareth") + 0.5, lon: 35.3035, lat: 32.6996, zoom: 12.6 },
            { t: B("c2_01").end + 0.6, lon: 35.3035, lat: 32.6996, zoom: 13.5 },
          ]}
          pins={[
            { at: s("c2_01", 0.2), p: "jerusalem", label: "JERUSALEM", side: "right", out: W("c2_01", "Galilee") },
            { at: W("c2_01", "Nazareth"), p: "nazareth", label: "NAZARETH", side: "right" },
          ]}
          routes={[{ at: W("c2_01", "hundred") - 0.1, dur: 1.4, pts: ["jerusalem", [35.27, 32.2], "nazareth"], dashed: true, color: colors.gold, width: 7, out: W("c2_01", "Galilee") + 0.3 }]}
          labels={[
            { at: s("c2_01", 0.2), p: [35.59, 32.82], text: "Sea of Galilee", size: 34, color: "#f6efe2", out: W("c2_01", "Nazareth") },
            { at: W("c2_01", "Galilee"), p: [35.38, 32.76], text: "LOWER GALILEE", italic: false, size: 40, color: "#f6efe2", out: W("c2_01", "Nazareth") + 0.4 },
          ]}
        >
          <Hud label="TO JERUSALEM" value="≈ 105 KM SOUTH" at={W("c2_01", "north")} corner="tr" />
        </MapShot>
      ),
    },
    {
      from: s("c2_02", 0.3),
      enter: "drop",
      el: (
        <PhotoShot
          src="img/pc_nazareth.jpg"
          layout="print"
          focus={[0.55, 0.5]}
          tag={{ text: "NAZARETH", sub: "Photochrom, 1890s · Library of Congress" }}
          notes={[
            { at: W("c2_02", "houses"), x: 0.05, y: 0.06, text: "simple houses", size: 54 },
            { at: W("c2_02", "cisterns"), x: 0.36, y: 0.06, text: "· cisterns", size: 54 },
            { at: W("c2_02", "tombs"), x: 0.62, y: 0.06, text: "· rock-cut tombs", size: 54 },
          ]}
        >
          <LowerThird at={W("c2_02", "Estimates")} text="POPULATION" sub="a few hundred? maybe ~2,000" />
        </PhotoShot>
      ),
    },
    {
      from: s("c2_03", 0.35),
      enter: "zoom",
      el: (
        <TerrainShot
          region="galilee"
          keys={[
            { t: s("c2_03", 0.35), target: [35.29, 32.725], dist: 14, az: 330, el: 40 },
            { t: B("c2_03").end, target: [35.29, 32.728], dist: 10, az: 345, el: 34 },
          ]}
          pins={[
            { at: s("c2_03", 0.1), p: "nazareth", label: "NAZARETH", side: "right", size: 0.8 },
            { at: W("c2_03", "Sepphoris"), p: "sepphoris", label: "SEPPHORIS", sub: "Antipas's new capital", side: "left" },
          ]}
          routes={[{ at: W("c2_03", "six") - 0.2, dur: 1.2, pts: ["nazareth", [35.292, 32.725], "sepphoris"], dashed: true }]}
          beacons={[{ at: W("c2_03", "stone"), p: "sepphoris", height: 0.8, color: "#ffd98a" }]}
        >
          <Hud label="DISTANCE" value="6 KM · ~1 HOUR ON FOOT" at={W("c2_03", "six")} corner="br" />
        </TerrainShot>
      ),
    },
    {
      from: s("c2_04", 0.3),
      enter: "tear",
      el: (
        <Kinetic
          tone="paper"
          items={[
            { at: B("c2_04").start, text: "“ISN'T THIS THE …?”  — MARK 6:3", size: 40, y: 170, font: "label", color: colors.gold, out: W("c2_04", "tekton") + 1.2 },
            { at: W("c2_04", "tekton"), text: "τέκτων", size: 200, y: 330, font: "display" },
            { at: W("c2_04", "carpenter"), text: "carpenter?", size: 84, y: 560, x: 560, font: "hand", style: "rise", color: colors.redDeep },
            { at: W("c2_04", "builder"), text: "builder?", size: 84, y: 560, x: 960, font: "hand", style: "rise", color: colors.redDeep },
            { at: W("c2_04", "craftsman"), text: "craftsman?", size: 84, y: 560, x: 1370, font: "hand", style: "rise", color: colors.redDeep },
            { at: W("c2_04", "building"), text: "SEPPHORIS BUILDING BOOM → WORK?", size: 54, y: 740, style: "type", font: "type" },
            { at: W("c2_04", "know"), text: "WE DON'T KNOW.", size: 64, y: 860, color: colors.red },
          ]}
        />
      ),
    },
    {
      from: s("c2_05", 0.35),
      enter: "whip",
      el: (
        <TerrainShot
          region="galilee"
          keys={[
            { t: s("c2_05", 0.35), target: "nazareth", dist: 22, az: 60, el: 38 },
            { t: W("c2_06", "Capernaum"), target: [35.5, 32.84], dist: 30, az: 40, el: 36 },
            { t: W("c2_06", "border"), target: "capernaum", dist: 14, az: 20, el: 32 },
            { t: B("c2_06").end + 0.5, target: "capernaum", dist: 11, az: 5, el: 30 },
          ]}
          pins={[
            { at: s("c2_05", 0.1), p: "nazareth", label: "NAZARETH", side: "left", size: 0.8 },
            { at: W("c2_06", "Capernaum"), p: "capernaum", label: "CAPERNAUM", sub: "fishing town", side: "left" },
          ]}
          routes={[
            { at: W("c2_05", "leaves"), dur: 2.4, pts: ["nazareth", [35.38, 32.74], [35.47, 32.79], "magdala", "capernaum"], dashed: true },
            { at: W("c2_06", "border"), dur: 1.4, pts: [[35.635, 32.95], [35.63, 32.91], [35.625, 32.89]], color: colors.gold, width: 6, dashed: true },
          ]}
          labels={[
            { at: W("c2_06", "Antipas's"), p: [35.5, 32.93], text: "ANTIPAS", italic: false, size: 30, color: "#1f4f43" },
            { at: W("c2_06", "Philip's"), p: [35.72, 32.93], text: "PHILIP", italic: false, size: 30, color: "#7a5a14" },
            { at: s("c2_05", 0), p: [35.58, 32.8], text: "Sea of Galilee", size: 32 },
          ]}
        >
          <LowerThird at={W("c2_06", "Fishermen")} text="CROSSROADS" sub="fishermen · tax collectors · travelers" />
        </TerrainShot>
      ),
    },
    {
      from: s("c2_07", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/calling_peter_earlom.jpg"
          focus={[0.45, 0.5]}
          tag={{ text: "CHRIST SUMMONING PETER AND ANDREW", sub: "Richard Earlom, 1776 · The Met" }}
        >
          <LowerThird at={W("c2_07", "Simon")} text="THE FIRST FOLLOWERS" sub="Simon Peter · Andrew · James · John" />
        </PhotoShot>
      ),
    },
    {
      from: s("c2_08", 0.3),
      enter: "zoom",
      el: (
        <TerrainShot
          region="galilee"
          keys={[
            { t: s("c2_08", 0.3), target: [35.59, 32.9], dist: 12, az: 350, el: 48 },
            { t: B("c2_08").end + 0.6, target: [35.59, 32.9], dist: 9, az: 15, el: 52 },
          ]}
          spin={0.8}
          pins={[
            { at: W("c2_08", "Capernaum"), p: "capernaum", label: "CAPERNAUM", side: "bottom", size: 0.75 },
            { at: W("c2_08", "Bethsaida"), p: "bethsaida", label: "BETHSAIDA", side: "right", size: 0.75 },
            { at: W("c2_08", "Chorazin"), p: "chorazin", label: "CHORAZIN", side: "top", size: 0.75 },
          ]}
          areas={[{ at: W("c2_08", "triangle"), poly: ["capernaum", "bethsaida", "chorazin"], fill: "rgba(200,48,42,0.25)", stroke: colors.red }]}
        >
          <Hud label="THE 'EVANGELICAL TRIANGLE'" value="≈ 5 KM ACROSS" at={W("c2_08", "kilometers")} corner="tl" />
        </TerrainShot>
      ),
    },
    {
      from: s("c2_09", 0.35),
      enter: "flash",
      el: (
        <Evidence
          kind="boat"
          no={2}
          title="THE GALILEE BOAT"
          found="1986 · SHORE NEAR MAGDALA"
          caption="Schematic · the boat is displayed at Kibbutz Ginosar"
          lines={[
            { at: W("c2_09", "boat"), text: "8.2 m long · 2.3 m wide" },
            { at: W("c2_09", "dates"), text: "c. 100 BC – AD 70" },
            { at: W("c2_09", "fishermen") , text: "patched again and again:" },
            { at: W("c2_09", "fishermen") + 0.9, text: "a working fishing boat" },
          ]}
        />
      ),
    },
    {
      from: s("c2_10", 0.3),
      enter: "whip",
      el: (
        <Evidence
          kind="synagogue"
          no={3}
          title="THE MAGDALA SYNAGOGUE"
          found="2009 · MAGDALA"
          caption="Simplified plan"
          lines={[
            { at: W("c2_10", "synagogue"), text: "first century AD" },
            { at: W("c2_10", "era") , text: "stone benches on all sides" },
            { at: W("c2_10", "teaching"), text: "the kind of hall where" },
            { at: W("c2_10", "teaching") + 0.8, text: "Jesus is said to teach" },
          ]}
        />
      ),
    },
    {
      from: s("c2_11", 0.35),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c2_11", 0.35), lon: 35.4, lat: 32.35, zoom: 9.05 },
            { t: B("c2_11").end, lon: 35.35, lat: 32.3, zoom: 9.25 },
          ]}
          areas={[
            { at: W("c2_11", "Galilee"), poly: GALILEE, fill: "rgba(47,111,95,0.38)", stroke: "#2f6f5f", label: "HEROD ANTIPAS", labelAt: [35.42, 33.06], labelColor: "#1f4f43" },
            { at: W("c2_11", "Rome"), poly: ARCHELAUS, hatch: true, label: "ROME · PILATE", labelAt: [35.0, 31.7] },
          ]}
          pins={[
            { at: W("c2_11", "split") + 0.2, p: "nazareth", label: "NAZARETH", side: "left", size: 0.7 },
            { at: W("c2_11", "split") + 0.4, p: "capernaum", label: "CAPERNAUM", side: "right", size: 0.7 },
            { at: W("c2_11", "Jerusalem"), p: "jerusalem", label: "JERUSALEM", side: "right", size: 0.75 },
          ]}
          notes={[{ at: W("c2_11", "public"), p: "nazareth", text: "most of his ministry: here", dx: -560, dy: 70, size: 52 }]}
        />
      ),
    },
    {
      from: s("c2_12", 0.35),
      enter: "fade",
      el: (
        <MapShot
          cam={[
            { t: s("c2_12", 0.35), lon: 35.45, lat: 31.72, zoom: 9.9 },
            { t: B("c2_12").end, lon: 35.5, lat: 31.68, zoom: 10.2 },
          ]}
          pins={[
            { at: W("c2_12", "Jordan"), p: [35.553, 31.837], label: "JOHN BAPTIZES", sub: "Jordan River", side: "right" },
            { at: W("c2_12", "Machaerus"), p: "machaerus", label: "MACHAERUS", sub: "Antipas's fortress", side: "right", color: colors.redDeep },
            { at: s("c2_12", 0), p: "jerusalem", label: "JERUSALEM", side: "left", size: 0.7 },
          ]}
          routes={[{ at: W("c2_12", "arrested"), dur: 1.2, pts: [[35.553, 31.837], [35.6, 31.72], "machaerus"], color: colors.redDeep }]}
          labels={[{ at: s("c2_12", 0), p: [35.5, 31.5], text: "Dead Sea", size: 34 }]}
          notes={[{ at: W("c2_12", "executed"), p: "machaerus", text: "executed", dx: 40, dy: 60, size: 60, color: colors.redDeep }]}
        />
      ),
    },
    {
      from: s("c2_13", 0.3),
      enter: "flash",
      el: (
        <PhotoShot
          src="img/salome_solario.jpg"
          layout="right"
          focus={[0.5, 0.45]}
          tag={{ text: "SALOME WITH THE HEAD OF JOHN THE BAPTIST", sub: "Andrea Solario, c. 1507–09 · The Met" }}
          panel={
            <Kinetic
              shake={false}
              items={[
                { at: W("c2_13", "wondered"), text: "“John,", size: 110, x: 420, y: 380, font: "display" },
                { at: W("c2_13", "back"), text: "back from the dead?”", size: 72, x: 420, y: 520, font: "display", style: "rise" },
                { at: B("c2_13").end - 0.6, text: "— MARK 6:16", size: 36, x: 420, y: 640, style: "rise", color: colors.gold },
              ]}
            />
          }
        />
      ),
    },
    {
      from: s("c2_14", 0.35),
      enter: "tear",
      el: (
        <Kinetic
          tone="dark"
          items={[
            { at: W("c2_14", "Galilee"), text: "GALILEE", size: 96, x: 520, y: 330, color: "#7fc4ab" },
            { at: W("c2_14", "dangerous"), text: "dangerous", size: 64, x: 520, y: 450, font: "hand", style: "rise" },
            { at: W("c2_14", "Jerusalem"), text: "JERUSALEM", size: 96, x: 1400, y: 330, color: "#ff8a7e" },
            { at: W("c2_14", "more"), text: "MORE dangerous", size: 64, x: 1400, y: 450, font: "hand", style: "rise", color: "#ff8a7e" },
            { at: W("c2_14", "soldiers"), text: "• Rome's soldiers", size: 46, x: 1400, y: 580, font: "type", style: "type" },
            { at: W("c2_14", "governor"), text: "• Rome's governor", size: 46, x: 1400, y: 650, font: "type", style: "type" },
            { at: W("c2_14", "aristocracy"), text: "• a nervous Temple elite", size: 46, x: 1400, y: 720, font: "type", style: "type" },
          ]}
        />
      ),
    },
    {
      from: s("c2_15", 0.4),
      enter: "zoom",
      el: (
        <TerrainShot
          region="levant"
          keys={[
            { t: s("c2_15", 0.4), target: [35.3, 32.3], dist: 75, az: 178, el: 34 },
            { t: B("c2_15").end + 0.4, target: [35.27, 31.95], dist: 85, az: 180, el: 30 },
          ]}
          spin={0}
          fog={[8, 45]}
          pins={[
            { at: s("c2_15", 0.2), p: "nazareth", label: "GALILEE", side: "right" },
            { at: W("c2_15", "city"), p: "jerusalem", label: "JERUSALEM", side: "right" },
          ]}
          routes={[{ at: W("c2_15", "south") - 0.2, dur: 1.8, pts: ["nazareth", [35.25, 32.3], [35.25, 32.0], "jerusalem"], dashed: true, lift: 0.08 }]}
        />
      ),
    },
    {
      from: s("c2_16", 0.3),
      enter: "fade",
      el: <QuoteShot beat="c2_16" text="He set his face to go to Jerusalem." source="LUKE 9:51" highlight={["Jerusalem"]} bg="img/jerusalem_photochrom_olives.jpg" size={96} />,
    },
  ],
};

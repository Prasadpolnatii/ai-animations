import { colors } from "../../theme";
import { ChapterDef } from "../Chapter";
import { AscentChart, Kinetic, LowerThird, QuoteShot } from "../shots/Graphics";
import { MapShot } from "../shots/MapShot";
import { PhotoShot } from "../shots/PhotoShot";
import { Hud, TerrainShot } from "../shots/TerrainShot";
import { TEMPLE_PLATFORM, WALLS } from "../geoData";
import { B, W } from "../time";
import ascent from "../../data/ascent.json";
import { LonLat } from "../../lib/geo";

const s = (id: string, lead = 0.3) => B(id).start - lead;
const ROAD = (ascent.route as number[][]).map((p) => [p[0], p[1]] as LonLat);
const SAMARIA: LonLat[] = [[34.95, 32.45], [35.45, 32.5], [35.55, 32.2], [35.5, 31.98], [35.1, 31.95], [34.95, 32.1]];
const VIA_SAMARIA: LonLat[] = [[35.3035, 32.6996], [35.3, 32.46], [35.285, 32.21], [35.24, 31.95], [35.2316, 31.7781]];
const VIA_JORDAN: LonLat[] = [[35.3035, 32.6996], [35.52, 32.55], [35.56, 32.2], [35.53, 31.95], [35.444, 31.856]];

export const C3: ChapterDef = {
  id: "c3",
  kicker: "GALILEE → JERUSALEM",
  shots: [
    {
      from: s("c3_01", 0.5),
      enter: "burn",
      el: (
        <TerrainShot
          region="levant"
          keys={[
            { t: s("c3_01", 0.5), target: [35.3, 32.3], dist: 120, az: 170, el: 46 },
            { t: W("c3_02", "Samaria"), target: [35.28, 32.25], dist: 100, az: 178, el: 40 },
            { t: B("c3_02").end + 0.6, target: [35.27, 32.2], dist: 92, az: 182, el: 38 },
          ]}
          spin={0}
          fog={[8, 45]}
          pins={[
            { at: s("c3_01", 0.2), p: "nazareth", label: "NAZARETH", side: "right" },
            { at: s("c3_01", 0.0), p: "jerusalem", label: "JERUSALEM", side: "right" },
          ]}
          routes={[{ at: W("c3_02", "shortest"), dur: 2.0, pts: VIA_SAMARIA, lift: 0.08 }]}
          labels={[{ at: W("c3_02", "Samaria"), p: [35.25, 32.25], text: "SAMARIA", italic: false, size: 36, color: colors.redDeep }]}
        >
          <Hud label="ON FOOT" value="3–4 DAYS" at={W("c3_02", "days")} corner="tr" />
        </TerrainShot>
      ),
    },
    {
      from: s("c3_03", 0.35),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c3_03", 0.35), lon: 35.22, lat: 32.15, zoom: 9.55 },
            { t: B("c3_03").end, lon: 35.22, lat: 32.05, zoom: 9.75 },
          ]}
          areas={[{ at: W("c3_03", "Jews"), poly: SAMARIA, hatch: true, label: "SAMARIA", labelAt: [35.2, 32.38] }]}
          pins={[
            { at: W("c3_03", "Gerizim"), p: "gerizim", label: "MOUNT GERIZIM", sub: "the Samaritans' holy mountain", side: "right", color: colors.redDeep },
            { at: W("c3_03", "Jerusalem"), p: "jerusalem", label: "JERUSALEM", sub: "the Jews' Temple", side: "right" },
          ]}
          notes={[{ at: W("c3_03", "refusing"), p: "gerizim", text: "“not welcome here” — Luke 9:53", dx: -620, dy: 90, size: 50 }]}
        />
      ),
    },
    {
      from: s("c3_04", 0.35),
      enter: "zoom",
      name: "sat-jordan-valley",
      el: (
        <MapShot
          base="satellite"
          drift={0}
          cam={[
            { t: s("c3_04", 0.35), lon: 35.42, lat: 32.32, zoom: 9.75 },
            { t: W("c3_04", "Jordan"), lon: 35.5, lat: 32.25, zoom: 10.0 },
            { t: B("c3_04").end + 0.5, lon: 35.48, lat: 31.93, zoom: 10.45 },
          ]}
          pins={[
            { at: s("c3_04", 0.2), p: "nazareth", label: "GALILEE", side: "left" },
            { at: W("c3_04", "Jericho"), p: "jericho", label: "JERICHO", side: "right" },
          ]}
          routes={[
            { at: s("c3_04", 0), dur: 0.01, pts: VIA_SAMARIA, color: "rgba(200,48,42,0.55)", width: 6, arrow: false, sfx: null },
            { at: W("c3_04", "long"), dur: 2.8, pts: VIA_JORDAN, color: colors.gold, width: 8 },
          ]}
          labels={[
            { at: W("c3_04", "Jordan"), p: [35.6, 32.3], text: "Jordan River", size: 34, color: "#f6efe2" },
            { at: s("c3_04", 0.1), p: [35.12, 32.18], text: "SAMARIA", italic: false, size: 34, color: "#ff8a7e" },
          ]}
        >
          <LowerThird at={W("c3_04", "long")} text="THE LONG WAY" sub="down the Jordan valley" />
        </MapShot>
      ),
    },
    {
      from: s("c3_05", 0.3),
      enter: "drop",
      el: (
        <PhotoShot
          src="img/pc_jericho.jpg"
          layout="print"
          focus={[0.5, 0.6]}
          tag={{ text: "THE PLAIN OF JERICHO", sub: "Photochrom, 1890s · Library of Congress" }}
          notes={[
            { at: W("c3_05", "palace"), x: 0.05, y: 0.05, text: "Herod's winter palace", size: 56 },
            { at: W("c3_05", "Zacchaeus"), x: 0.45, y: 0.62, text: "Zacchaeus climbs a tree", size: 52 },
          ]}
        />
      ),
    },
    {
      from: s("c3_06", 0.4),
      enter: "flash",
      el: (
        <TerrainShot
          region="wilderness"
          keys={[
            { t: s("c3_06", 0.4), target: "jericho", dist: 6, az: 250, el: 8, fov: 42 },
            { t: B("c3_06").end + 0.6, target: [35.38, 31.835], dist: 14, az: 255, el: 14, fov: 40 },
          ]}
          spin={0}
          fog={[10, 40]}
          pins={[{ at: s("c3_06", 0.1), p: "jericho", label: "JERICHO", side: "right" }]}
        />
      ),
    },
    {
      from: s("c3_07", 0.3),
      enter: "whip",
      el: <AscentChart at={W("c3_07", "Jericho")} dur={W("c3_07", "climb") - W("c3_07", "Jericho")} climbAt={W("c3_07", "climb")} />,
    },
    {
      from: s("c3_08", 0.35),
      enter: "zoom",
      el: (
        <TerrainShot
          region="wilderness"
          keys={[
            { t: s("c3_08", 0.35), target: [35.42, 31.845], dist: 7, az: 260, el: 18 },
            { t: W("c3_08", "climb"), target: [35.33, 31.815], dist: 8, az: 250, el: 22 },
            { t: B("c3_08").end + 1.0, target: [35.255, 31.775], dist: 9, az: 245, el: 24 },
          ]}
          spin={0}
          fog={[10, 40]}
          routes={[{ at: s("c3_08", 0.1), dur: B("c3_08").dur + 0.8, pts: ROAD, color: colors.red, lift: 0.05 }]}
          pins={[
            { at: s("c3_08", 0.1), p: "jericho", label: "JERICHO · −250 m", side: "right", size: 0.75 },
            { at: W("c3_08", "Jerusalem"), p: "jerusalem", label: "JERUSALEM · +750 m", side: "right", size: 0.75 },
          ]}
        >
          <LowerThird at={W("c3_08", "Bible")} text="“GOING UP TO JERUSALEM”" sub="not a metaphor" />
        </TerrainShot>
      ),
    },
    {
      from: s("c3_09", 0.3),
      enter: "drop",
      el: (
        <PhotoShot
          src="img/pc_khan_ahmar.jpg"
          layout="print"
          focus={[0.5, 0.55]}
          tag={{ text: "KHAN EL-AHMAR, ON THE ROAD TO JERICHO", sub: "traditionally the 'Inn of the Good Samaritan' · 1890s" }}
          notes={[
            { at: W("c3_09", "Dry"), x: 0.06, y: 0.06, text: "dry · steep · dangerous", size: 56 },
            { at: W("c3_09", "robbers"), x: 0.5, y: 0.75, text: "robbers!", size: 66, color: "#ff6b5a" },
          ]}
        />
      ),
    },
    {
      from: s("c3_10", 0.3),
      enter: "fade",
      el: (
        <Kinetic
          tone="paper"
          bg="img/pc_wadi_kelt.jpg"
          items={[
            { at: W("c3_10", "groups"), text: "PILGRIM CARAVANS", size: 90, y: 260, color: colors.paper },
            { at: W("c3_10", "Songs"), text: "SONGS OF ASCENTS", size: 120, y: 470, font: "display", color: colors.paper },
            { at: W("c3_10", "Psalms") + 0.2, text: "PSALMS 120 – 134", size: 54, y: 600, style: "rise", color: colors.gold },
            { at: W("c3_10", "sang"), text: "“I lift up my eyes to the hills…”  — Psalm 121", size: 50, y: 780, font: "hand", style: "rise", color: colors.paper },
          ]}
        />
      ),
    },
    {
      from: s("c3_11", 0.35),
      enter: "zoom",
      el: (
        <TerrainShot
          region="jerusalem"
          keys={[
            { t: s("c3_11", 0.35), target: [35.255, 31.775], dist: 6.5, az: 290, el: 30 },
            { t: B("c3_12").end + 0.6, target: [35.25, 31.776], dist: 4.6, az: 275, el: 27 },
          ]}
          pins={[
            { at: W("c3_11", "Olives"), p: "mountOfOlives", label: "MOUNT OF OLIVES", side: "top" },
            { at: W("c3_11", "Bethphage"), p: "bethphage", label: "BETHPHAGE", side: "right", size: 0.75 },
            { at: W("c3_11", "Bethany"), p: "bethany", label: "BETHANY", side: "right", size: 0.8 },
          ]}
          routes={[{ at: s("c3_11", 0), dur: 1.6, pts: [[35.3, 31.762], "bethany", "bethphage", "mountOfOlives"], lift: 0.04 }]}
        >
          <LowerThird at={W("c3_12", "Mary")} text="BETHANY" sub="home of Mary, Martha & Lazarus" />
          <Hud label="TO THE CITY" value="≈ 3 KM" at={W("c3_12", "three")} corner="tr" />
        </TerrainShot>
      ),
    },
    {
      from: s("c3_13", 0.4),
      enter: "fade",
      el: (
        <TerrainShot
          region="jerusalem"
          mood="dusk"
          keys={[
            { t: s("c3_13", 0.4), target: "templeMount", dist: 1.2, az: 266, el: 11, fov: 34 },
            { t: W("c3_13", "there"), target: "templeMount", dist: 1.45, az: 270, el: 14, fov: 38 },
            { t: B("c3_14").end + 2.0, target: "templeMount", dist: 2.0, az: 260, el: 21, fov: 40 },
          ]}
          spin={0.15}
          fog={[3, 16]}
          beacons={[{ at: W("c3_14", "Temple"), p: "templeMount", height: 0.7, width: 0.6 }]}
          areas={[
            { at: W("c3_13", "there"), poly: WALLS, fill: "rgba(59,49,40,0.22)", stroke: colors.paper },
            { at: W("c3_13", "there") + 0.3, poly: TEMPLE_PLATFORM, fill: "rgba(201,154,46,0.45)", stroke: "#f2c55c" },
          ]}
          labels={[{ at: W("c3_14", "city"), p: [35.2305, 31.7745], text: "the city", size: 34, color: colors.paper }]}
          pins={[{ at: W("c3_14", "Temple") + 0.2, p: "templeMount", label: "THE TEMPLE", side: "top" }]}
        />
      ),
    },
    {
      from: s("c3_15", 0.4),
      enter: "fade",
      el: <QuoteShot beat="c3_15" text="When he saw the city, he wept over it." source="LUKE 19:41" highlight={["wept"]} bg="img/jerusalem_photochrom_olives.jpg" size={92} />,
    },
  ],
};

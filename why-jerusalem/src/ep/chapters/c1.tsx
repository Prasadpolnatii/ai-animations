import { colors } from "../../theme";
import { ChapterDef } from "../Chapter";
import { Evidence } from "../shots/Evidence";
import { Dossier, FamilyTree, Fuse, Kinetic, LowerThird } from "../shots/Graphics";
import { MapShot } from "../shots/MapShot";
import { PhotoShot } from "../shots/PhotoShot";
import { Hud, TerrainShot } from "../shots/TerrainShot";
import { B, W } from "../time";
import { LonLat } from "../../lib/geo";

// The coastal corridor between sea and desert: Africa <-> Asia.
const LAND_BRIDGE: LonLat[] = [
  [32.3, 31.1], [34.2, 31.4], [34.9, 32.8], [35.5, 34.3], [35.9, 35.6], [36.8, 36.6], [38.0, 36.4],
  [37.2, 34.5], [36.6, 33.0], [36.0, 31.0], [35.0, 29.6], [34.0, 29.8], [32.5, 30.2],
];
// Herod's kingdom divided (approximate boundaries, 4 BC).
export const ARCHELAUS: LonLat[] = [[34.45, 31.6], [34.88, 32.62], [35.15, 32.5], [35.55, 32.42], [35.55, 31.75], [35.45, 31.1], [35.2, 30.95], [34.6, 31.15]];
export const GALILEE: LonLat[] = [[35.12, 32.55], [35.18, 33.08], [35.5, 33.12], [35.64, 32.9], [35.6, 32.62], [35.5, 32.5]];
export const PEREA: LonLat[] = [[35.56, 31.6], [35.58, 32.3], [35.76, 32.36], [35.86, 31.9], [35.8, 31.55]];
export const PHILIP: LonLat[] = [[35.66, 32.75], [35.62, 33.3], [36.0, 33.6], [36.6, 33.2], [36.6, 32.7], [36.0, 32.62]];
const TEMPLE_PLATFORM: LonLat[] = [[35.2338, 31.7808], [35.2369, 31.7804], [35.2374, 31.7763], [35.2346, 31.776]];

const s = (id: string, lead = 0.3) => B(id).start - lead;

/** Region labels used by both halves of the opener (satellite, then paper map). */
const C1_LABELS: { at: number; p: LonLat; text: string; size: number; italic?: boolean; color?: string }[] = [
  { at: W("c1_02", "Mediterranean"), p: [30.5, 34.0], text: "Mediterranean Sea", size: 38 },
  { at: W("c1_02", "desert"), p: [39.5, 30.0], text: "ARABIAN DESERT", italic: false, size: 34, color: "rgba(59,49,40,0.7)" },
  { at: W("c1_02", "Egypt"), p: [30.8, 27.6], text: "EGYPT", italic: false, size: 46, color: colors.inkSoft },
  { at: W("c1_02", "Syria"), p: [38.2, 35.3], text: "SYRIA", italic: false, size: 46, color: colors.inkSoft },
  { at: W("c1_02", "Mesopotamia"), p: [43.8, 33.4], text: "MESOPOTAMIA", italic: false, size: 46, color: colors.inkSoft },
];

export const C1: ChapterDef = {
  id: "c1",
  kicker: "JUDEA · 63 BC – AD 26",
  shots: [
    // 1. Where it sits: a satellite pull-out from Jerusalem to the whole eastern Mediterranean.
    {
      from: s("c1_01", 0.5),
      enter: "burn",
      name: "sat-pullout",
      el: (
        <MapShot
          base="satellite"
          drift={0}
          roll={0.22}
          cam={[
            { t: s("c1_01", 0.5), lon: 35.2353, lat: 31.778, zoom: 13.9 },
            { t: B("c1_01").end, lon: 35.24, lat: 31.775, zoom: 12.4 },
            { t: W("c1_02", "strip") + 0.2, lon: 35.6, lat: 31.6, zoom: 6.5 },
            { t: B("c1_02").end + 0.5, lon: 35.8, lat: 31.7, zoom: 6.2 },
          ]}
          pins={[{ at: s("c1_01", 0.1), p: "jerusalem", label: "JERUSALEM", sub: "today", side: "right" }]}
          areas={[{ at: W("c1_02", "strip"), poly: LAND_BRIDGE, fill: "rgba(201,154,46,0.18)", stroke: "#f2c55c" }]}
          labels={C1_LABELS.map((l) => (l.color === undefined ? { ...l, color: "rgba(246,239,226,0.92)" } : { ...l, color: "rgba(40,30,22,0.85)" }))}
        />
      ),
    },
    {
      from: s("c1_03", 0.3),
      enter: "fade",
      el: (
        <MapShot
          cam={[
            { t: s("c1_03", 0.3), lon: 35.8, lat: 31.7, zoom: 6.2 },
            { t: W("c1_03", "Africa"), lon: 36.0, lat: 31.8, zoom: 5.7 },
            { t: W("c1_04", "Assyrians") - 0.4, lon: 36.5, lat: 33.0, zoom: 5.45 },
            { t: B("c1_04").end, lon: 36.0, lat: 33.2, zoom: 5.5 },
          ]}
          areas={[{ at: s("c1_03", 0.6), poly: LAND_BRIDGE, hatch: true, out: W("c1_04", "Assyrians") - 0.3 }]}
          labels={[
            ...C1_LABELS.map((l) => ({ ...l, at: s("c1_03", 0.6) })),
            { at: W("c1_03", "Africa"), p: [27.5, 25.0], text: "AFRICA", italic: false, size: 64, color: "rgba(143,29,24,0.75)" },
            { at: W("c1_03", "Asia"), p: [44.5, 37.8], text: "ASIA", italic: false, size: 64, color: "rgba(143,29,24,0.75)" },
          ]}
          routes={[
            { at: W("c1_03", "move"), dur: 1.6, pts: ["egypt", [33.4, 30.8], [34.9, 32.4], [36.2, 34.8], [38.5, 36.2], "mesopotamia"], width: 10, color: colors.redDeep, out: W("c1_04", "Assyrians") - 0.3 },
            { at: W("c1_04", "Assyrians"), dur: 1.1, pts: ["nineveh", [38.6, 36.1], [36.6, 34.4], "jerusalem"], width: 9, label: { text: "ASSYRIA · 701 BC", dx: 150, dy: -230 } },
            { at: W("c1_04", "Babylonians"), dur: 1.1, pts: ["babylon", [40.5, 34.6], [37.0, 33.6], "jerusalem"], width: 9, label: { text: "BABYLON · 587 BC", dx: 280, dy: -40 } },
            { at: W("c1_04", "Persians"), dur: 1.2, pts: ["persepolis", [47.5, 32.0], "babylon", [39.0, 33.0], "jerusalem"], width: 9, label: { text: "PERSIA · 539 BC", dx: 420, dy: 60 } },
            { at: W("c1_04", "Alexander"), dur: 1.4, pts: ["macedonia", [26.5, 39.2], [32.0, 37.2], [36.2, 36.7], [35.2, 33.3], [34.4, 31.5], "alexandria"], width: 9, label: { text: "ALEXANDER · 332 BC", dx: -160, dy: 70 } },
          ]}
          notes={[{ at: W("c1_03", "squeeze"), p: [35.5, 33.0], text: "the only way through", dx: -620, dy: -40, size: 56 }]}
        />
      ),
    },
    // 2. Rome's turn: Pompey 63 BC.
    {
      from: s("c1_05", 0.35),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c1_05", 0.35), lon: 24, lat: 37.5, zoom: 5.05 },
            { t: W("c1_05", "captured"), lon: 33, lat: 34, zoom: 5.4 },
            { t: W("c1_05", "Josephus"), lon: 35.25, lat: 31.8, zoom: 8.6 },
          ]}
          pins={[
            { at: s("c1_05", 0.1), p: "rome", label: "ROMA", side: "left", color: colors.redDeep },
            { at: W("c1_05", "Jerusalem"), p: "jerusalem", label: "JERUSALEM", side: "right" },
          ]}
          routes={[{ at: W("c1_05", "Rome's") - 0.1, dur: 1.9, pts: ["rome", [17.5, 39.5], [24, 37], [30, 36.4], [35.5, 36.4], "damascus", "jerusalem"], width: 9, label: { text: "POMPEY · 63 BC", dx: -180, dy: -60, at: W("c1_05", "general") } }]}
        />
      ),
    },
    {
      from: W("c1_05", "walked") - 0.2,
      enter: "flash",
      el: (
        <Kinetic
          bg="img/temple_arch_salzmann.jpg"
          items={[
            { at: W("c1_05", "holiest"), text: "THE HOLY OF HOLIES", size: 120 },
            { at: W("c1_05", "only"), text: "HIGH PRIEST ONLY · ONCE A YEAR", size: 52, y: 680, style: "type", font: "type", color: "#ffd86b" },
            { at: W("c1_05", "Pompey") + 999, text: "", size: 1 },
            { at: W("c1_06", "never"), text: "NEVER FORGOTTEN", size: 66, y: 820, style: "rise", color: "#ff8a7e" },
          ]}
        />
      ),
    },
    // 3. Herod.
    {
      from: s("c1_07", 0.4),
      enter: "tear",
      el: (
        <Dossier
          name="HEROD"
          role="CLIENT KING · APPOINTED BY ROME"
          fields={[
            { k: "RULED", v: "37 – 4 BC", at: W("c1_07", "strongman") },
            { k: "TITLE", v: "King of Judea", at: W("c1_07", "name") },
            { k: "KNOWN FOR", v: "Building. Paranoia.", at: W("c1_08", "builder") },
          ]}
          stamp={{ text: "ROME'S MAN", at: W("c1_07", "Herod") + 0.3 }}
        />
      ),
    },
    {
      from: W("c1_08", "fortress") - 0.4,
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: W("c1_08", "fortress") - 0.4, lon: 35.2, lat: 31.9, zoom: 8.0 },
            { t: W("c1_08", "Masada") + 0.4, lon: 35.3, lat: 31.55, zoom: 8.55 },
            { t: W("c1_08", "Caesarea"), lon: 35.05, lat: 32.0, zoom: 8.3 },
          ]}
          pins={[
            { at: W("c1_08", "Masada"), p: "masada", label: "MASADA", sub: "cliff fortress", side: "right" },
            { at: W("c1_08", "Herodium"), p: "herodium", label: "HERODIUM", sub: "palace on a man-made hill", side: "left" },
            { at: W("c1_08", "Caesarea"), p: "caesarea", label: "CAESAREA", sub: "new port city", side: "right" },
            { at: s("c1_08", 0), p: "jerusalem", label: "JERUSALEM", side: "right", size: 0.7 },
          ]}
          labels={[{ at: s("c1_08", 0), p: [35.48, 31.5], text: "Dead Sea", size: 30 }, { at: s("c1_08", 0), p: [34.5, 32.2], text: "Mediterranean", size: 32 }]}
        />
      ),
    },
    // 4. The Temple: 3D Jerusalem.
    {
      from: s("c1_09", 0.4),
      enter: "zoom",
      el: (
        <TerrainShot
          region="jerusalem"
          keys={[
            { t: s("c1_09", 0.4), target: "templeMount", dist: 6, az: 70, el: 34 },
            { t: W("c1_09", "platform"), target: "templeMount", dist: 2.2, az: 40, el: 28 },
            { t: B("c1_09").end + 0.5, target: "templeMount", dist: 1.1, az: 15, el: 22 },
          ]}
          areas={[{ at: W("c1_09", "platform"), poly: TEMPLE_PLATFORM, fill: "rgba(201,154,46,0.45)", stroke: "#f2c55c" }]}
          beacons={[{ at: W("c1_09", "masterpiece"), p: "templeMount", height: 1.1 }]}
          pins={[{ at: W("c1_09", "Temple"), p: "templeMount", label: "THE TEMPLE", side: "top" }]}
          labels={[{ at: W("c1_09", "Temple") + 0.6, p: "mountOfOlives", text: "Mount of Olives", size: 30 }]}
        >
          <Hud label="TEMPLE PLATFORM" value="≈ 14 HECTARES" at={W("c1_09", "largest")} />
        </TerrainShot>
      ),
    },
    {
      from: W("c1_09", "stones") - 0.3,
      enter: "flash",
      el: (
        <PhotoShot
          src="img/temple_arch_salzmann.jpg"
          focus={[0.5, 0.45]}
          tag={{ text: "HERODIAN MASONRY, TEMPLE ENCLOSURE", sub: "Auguste Salzmann, 1854 · The Met" }}
          notes={[{ at: W("c1_09", "hundreds"), x: 0.08, y: 0.08, text: "stones weighing hundreds of tons", size: 60 }]}
          circles={[{ at: W("c1_09", "weigh"), x: 0.5, y: 0.55, rx: 0.32, ry: 0.22 }]}
          title={{ text: "46 YEARS", sub: "AND STILL UNDER CONSTRUCTION", at: W("c1_10", "forty six"), size: 200 }}
        />
      ),
    },
    // 5. Paranoia: the family tree.
    {
      from: s("c1_11", 0.4),
      enter: "tear",
      el: <FamilyTree at={s("c1_11", 0.2)} mariamneX={W("c1_11", "wives")} xAt={[W("c1_11", "three"), W("c1_11", "three") + 0.35, W("c1_11", "sons")]} heirsAt={W("c1_12", "surviving")} />,
    },
    // 6. The split kingdom, then Rome takes Judea.
    {
      from: s("c1_13", 0.35),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c1_13", 0.35), lon: 35.75, lat: 32.25, zoom: 8.45 },
            { t: B("c1_14").end, lon: 35.6, lat: 32.1, zoom: 8.7 },
          ]}
          areas={[
            { at: W("c1_13", "Archelaus"), poly: ARCHELAUS, fill: "rgba(200,48,42,0.28)", label: "ARCHELAUS", labelAt: [35.0, 31.75], out: W("c1_14", "removed") },
            { at: W("c1_13", "Antipas"), poly: GALILEE, fill: "rgba(47,111,95,0.35)", stroke: "#2f6f5f", label: "ANTIPAS", labelAt: [35.38, 32.85], labelColor: "#1f4f43" },
            { at: W("c1_13", "Perea"), poly: PEREA, fill: "rgba(47,111,95,0.35)", stroke: "#2f6f5f", label: "PEREA", labelAt: [35.72, 31.95], labelColor: "#1f4f43", labelSize: 26 },
            { at: W("c1_13", "Philip"), poly: PHILIP, fill: "rgba(201,154,46,0.35)", stroke: colors.gold, label: "PHILIP", labelAt: [36.1, 33.1], labelColor: "#7a5a14" },
            { at: W("c1_14", "Roman"), poly: ARCHELAUS, hatch: true, label: "ROMAN PROVINCE", labelAt: [35.0, 31.75], labelSize: 36 },
          ]}
          pins={[{ at: s("c1_13", 0), p: "jerusalem", label: "JERUSALEM", side: "left", size: 0.7 }]}
          notes={[
            { at: W("c1_14", "removed"), p: [34.6, 31.3], text: "removed by Rome!", dx: -330, dy: 10, size: 54 },
            { at: W("c1_14", "prefect"), p: [34.6, 31.3], text: "run by a Roman prefect", dx: -430, dy: 80, size: 50 },
          ]}
        >
          <LowerThird at={W("c1_12", "split") + 0.6} text="4 BC" sub="Herod's kingdom divided" out={W("c1_14", "Archelaus")} />
          <LowerThird at={W("c1_14", "six")} text="AD 6" sub="Judea under direct Roman rule" />
        </MapShot>
      ),
    },
    // 7. Pontius Pilate.
    {
      from: s("c1_15", 0.4),
      enter: "flash",
      el: (
        <Dossier
          name="PONTIUS PILATE"
          role="PREFECT OF JUDEA"
          fields={[
            { k: "TERM", v: "AD 26 – 36", at: W("c1_15", "Pilate") + 0.4 },
            { k: "REPORTS TO", v: "Emperor Tiberius", at: B("c1_15").end + 0.2 },
            { k: "BASE", v: "Caesarea, on the coast", at: W("c1_16", "Caesarea") },
          ]}
          stamp={{ text: "ROME", at: W("c1_15", "arrived") }}
        />
      ),
    },
    {
      from: W("c1_16", "coast") + 0.3,
      enter: "zoom",
      el: (
        <TerrainShot
          region="levant"
          keys={[
            { t: W("c1_16", "coast"), target: [34.95, 32.3], dist: 70, az: 120, el: 30 },
            { t: B("c1_16").end + 0.8, target: [35.12, 31.95], dist: 85, az: 105, el: 34 },
          ]}
          spin={0.3}
          fog={[8, 40]}
          pins={[
            { at: W("c1_16", "coast") + 0.5, p: "caesarea", label: "CAESAREA", sub: "theater · harbor · temple to the emperor", side: "left" },
            { at: W("c1_16", "Jerusalem"), p: "jerusalem", label: "JERUSALEM", side: "right" },
          ]}
          routes={[{ at: W("c1_16", "march") - 0.3, dur: 1.8, pts: ["caesarea", [34.95, 32.15], [35.0, 31.95], [35.12, 31.85], "jerusalem"], dashed: true, lift: 0.06 }]}
        >
          <Hud label="CAESAREA → JERUSALEM" value="≈ 100 KM · 2–3 DAYS" at={W("c1_16", "march")} corner="br" />
        </TerrainShot>
      ),
    },
    // 8. Hard evidence: the Pilate Stone.
    {
      from: s("c1_17", 0.4),
      enter: "flash",
      el: (
        <Evidence
          kind="pilate"
          no={1}
          title="THE PILATE STONE"
          found="1961 · CAESAREA"
          caption="Reconstruction for illustration · original in the Israel Museum"
          lines={[
            { at: W("c1_17", "names"), text: "…TIVS PILATVS" },
            { at: W("c1_17", "names") + 0.9, text: "…ECTVS IVDAE" },
            { at: W("c1_17", "prefect"), text: "= [Pon]tius Pilate," },
            { at: W("c1_17", "prefect") + 0.8, text: "  [pref]ect of Judea" },
          ]}
        />
      ),
    },
    // 9. Collisions: the standards and the aqueduct.
    {
      from: s("c1_18", 0.35),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c1_18", 0.35), lon: 35.05, lat: 32.15, zoom: 8.7 },
            { t: B("c1_18").end, lon: 35.08, lat: 32.13, zoom: 8.85 },
          ]}
          pins={[
            { at: s("c1_18", 0.1), p: "caesarea", label: "CAESAREA", side: "left" },
            { at: s("c1_18", 0.1), p: "jerusalem", label: "JERUSALEM", side: "right" },
          ]}
          routes={[
            { at: W("c1_18", "troops"), dur: 1.3, pts: ["caesarea", [35.0, 32.0], [35.12, 31.86], "jerusalem"], color: colors.redDeep, width: 9, label: { text: "ROMAN STANDARDS", dx: 40, dy: -70 } },
            { at: W("c1_18", "Crowds"), dur: 1.5, pts: ["jerusalem", [35.25, 31.95], [35.15, 32.25], "caesarea"], color: "#2f4f6f", width: 11, curve: 0.25, label: { text: "PROTEST MARCH", dx: 0, dy: -60 } },
          ]}
          notes={[{ at: W("c1_18", "idolatry"), p: "jerusalem", text: "images of the emperor = idolatry", dx: -560, dy: 70, size: 48 }]}
          counters={[{ at: W("c1_18", "refused"), dur: 1.0, xy: [1500, 260], from: 0, to: 5, unit: "DAYS", label: "sit-in at Caesarea" }]}
        />
      ),
    },
    {
      from: s("c1_19", 0.3),
      enter: "zoom",
      el: (
        <MapShot
          cam={[
            { t: s("c1_19", 0.3), lon: 35.21, lat: 31.74, zoom: 11.3 },
            { t: B("c1_19").end, lon: 35.21, lat: 31.735, zoom: 11.55 },
          ]}
          pins={[
            { at: s("c1_19", 0.1), p: "templeMount", label: "TEMPLE", side: "right", size: 0.75 },
            { at: W("c1_19", "aqueduct"), p: "solomonsPools", label: "SPRINGS & POOLS", side: "left", size: 0.75 },
          ]}
          routes={[{ at: W("c1_19", "aqueduct"), dur: 1.6, pts: ["solomonsPools", [35.185, 31.7], [35.2, 31.725], [35.215, 31.745], [35.228, 31.766], "templeMount"], color: "#2f6f8f", width: 8, label: { text: "AQUEDUCT", dx: -140, dy: 30 } }]}
          notes={[
            { at: W("c1_19", "money"), p: "templeMount", text: "paid with sacred Temple money", dx: 40, dy: 40, size: 50 },
            { at: W("c1_19", "beat"), p: "templeMount", text: "protest crushed", dx: 40, dy: 110, size: 56, color: colors.redDeep },
          ]}
        />
      ),
    },
    // 10. Who were the soldiers?
    {
      from: s("c1_20", 0.35),
      enter: "tear",
      el: (
        <PhotoShot
          src="img/soldier_marble.jpg"
          layout="left"
          focus={[0.5, 0.45]}
          grade="cold"
          tag={{ text: "HEAD OF A HELMETED SOLDIER", sub: "Roman, c. AD 69–79 · The Met" }}
          panel={
            <Kinetic
              tone="dark"
              shake={false}
              items={[
                { at: W("c1_20", "Mostly"), text: "NOT ITALIANS", size: 92, x: 380, y: 300 },
                { at: W("c1_20", "auxiliaries"), text: "AUXILIARIES", size: 72, x: 380, y: 450, style: "rise", color: "#ff8a7e" },
                { at: W("c1_20", "Caesarea"), text: "from Caesarea", size: 58, x: 380, y: 570, style: "type", font: "type" },
                { at: W("c1_20", "Sebaste"), text: "& Sebaste", size: 58, x: 380, y: 650, style: "type", font: "type" },
              ]}
            />
          }
        />
      ),
    },
    // 11. Powder keg.
    {
      from: s("c1_21", 0.35),
      enter: "flash",
      el: (
        <Kinetic
          tone="red"
          items={[
            { at: W("c1_21", "governor"), text: "A GOVERNOR", size: 120, y: 280, out: W("c1_22", "powder") - 0.1 },
            { at: W("c1_21", "people"), text: "A PEOPLE", size: 120, y: 460, out: W("c1_22", "powder") - 0.1 },
            { at: W("c1_21", "Temple"), text: "A TEMPLE", size: 120, y: 640, out: W("c1_22", "powder") - 0.1 },
            { at: W("c1_22", "powder"), text: "POWDER KEG", size: 210, y: 470, font: "display" },
            { at: W("c1_22", "north"), text: "↑ NORTH", size: 70, y: 760, style: "rise", color: colors.gold },
          ]}
        >
          <Fuse at={W("c1_22", "spark") - 0.3} dur={3.0} />
        </Kinetic>
      ),
    },
  ],
};

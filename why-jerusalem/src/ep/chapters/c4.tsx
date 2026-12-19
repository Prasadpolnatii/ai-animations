import { colors } from "../../theme";
import { ChapterDef } from "../Chapter";
import { Evidence } from "../shots/Evidence";
import { Kinetic, LowerThird, QuoteShot } from "../shots/Graphics";
import { MapShot } from "../shots/MapShot";
import { PhotoShot } from "../shots/PhotoShot";
import { Hud, TerrainShot } from "../shots/TerrainShot";
import { TEMPLE_PLATFORM, WALLS } from "../geoData";
import { B, W } from "../time";
import { Cue } from "../shot";

const s = (id: string, lead = 0.3) => B(id).start - lead;

export const C4: ChapterDef = {
  id: "c4",
  kicker: "JERUSALEM · SPRING",
  shots: [
    {
      from: s("c4_01", 0.5),
      enter: "burn",
      el: (
        <Kinetic
          bg="img/pc_jerusalem_general.jpg"
          items={[
            { at: B("c4_01").start, text: "TO UNDERSTAND WHAT HAPPENED NEXT…", size: 46, y: 260, font: "label", out: W("c4_01", "Passover") - 0.1 },
            { at: W("c4_01", "Passover"), text: "PASSOVER", size: 200, y: 400, font: "display" },
            { at: W("c4_01", "Passover") + 0.5, text: "פסח · PESACH", size: 56, y: 560, style: "rise", color: colors.gold },
            { at: W("c4_02", "slavery"), text: "OUT OF SLAVERY IN EGYPT", size: 58, y: 700, style: "type", font: "type" },
            { at: W("c4_02", "liberation"), text: "A FESTIVAL OF LIBERATION", size: 70, y: 800, style: "rise", color: "#ffd86b" },
          ]}
        />
      ),
    },
    {
      from: s("c4_03", 0.25),
      enter: "flash",
      el: (
        <PhotoShot
          src="img/augustus_marble.jpg"
          layout="left"
          grade="cold"
          focus={[0.5, 0.4]}
          tag={{ text: "AUGUSTUS, FIRST ROMAN EMPEROR", sub: "Marble portrait, c. AD 14–37 · The Met" }}
          panel={
            <Kinetic
              shake={false}
              items={[
                { at: W("c4_03", "imagine"), text: "…celebrating freedom", size: 64, x: 380, y: 380, font: "hand", style: "rise" },
                { at: W("c4_03", "eyes"), text: "UNDER ROME", size: 120, x: 380, y: 540, color: "#ff8a7e" },
              ]}
            />
          }
        />
      ),
    },
    {
      from: s("c4_04", 0.35),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c4_04", 0.35), lon: 33.5, lat: 33.5, zoom: 5.4 },
            { t: B("c4_04").end, lon: 34.0, lat: 33.0, zoom: 5.55 },
          ]}
          pins={[{ at: s("c4_04", 0.1), p: "jerusalem", label: "JERUSALEM", side: "right" }]}
          routes={[
            { at: W("c4_04", "Galilee"), dur: 0.9, pts: ["nazareth", "jerusalem"], width: 8, label: { text: "GALILEE", dx: 60, dy: -110 } },
            { at: W("c4_04", "Egypt"), dur: 1.0, pts: ["alexandria", [33, 31.2], "jerusalem"], width: 8, curve: 0.15, label: { text: "EGYPT", dx: -360, dy: 60 } },
            { at: W("c4_04", "Babylon"), dur: 1.1, pts: ["babylon", [39, 33.5], "jerusalem"], width: 8, curve: -0.12, label: { text: "BABYLON", dx: 430, dy: -20 } },
            { at: W("c4_04", "Rome"), dur: 1.3, pts: ["rome", [20, 36.5], [29, 34.5], "jerusalem"], width: 8, label: { text: "ROME", dx: -900, dy: -280 } },
          ]}
        >
          <LowerThird at={W("c4_04", "residents")} text="NORMAL DAY" sub="a few tens of thousands" out={W("c4_04", "swell")} />
          <LowerThird at={W("c4_04", "swell")} text="PASSOVER" sub="several times that" />
        </MapShot>
      ),
    },
    {
      from: s("c4_05", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/jerusalem_photochrom_olives.jpg"
          focus={[0.5, 0.6]}
          tag={{ text: "JERUSALEM FROM THE MOUNT OF OLIVES", sub: "Photochrom, 1890s · Library of Congress" }}
          title={{ text: "2,700,000 ?", sub: "JOSEPHUS'S FIGURE — ALMOST CERTAINLY EXAGGERATED", at: W("c4_05", "enormous"), out: W("c4_05", "agrees"), size: 170 }}
          notes={[{ at: W("c4_05", "hillsides"), x: 0.1, y: 0.62, text: "pilgrim camps on every hillside", size: 58 }]}
        />
      ),
    },
    {
      from: s("c4_06", 0.3),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c4_06", 0.3), lon: 35.05, lat: 32.15, zoom: 8.7 },
            { t: B("c4_06").end, lon: 35.1, lat: 32.05, zoom: 8.9 },
          ]}
          pins={[
            { at: s("c4_06", 0.1), p: "caesarea", label: "CAESAREA", side: "left" },
            { at: s("c4_06", 0.1), p: "jerusalem", label: "JERUSALEM", side: "right" },
          ]}
          routes={[{ at: W("c4_06", "prefect"), dur: 1.6, pts: ["caesarea", [35.0, 32.0], [35.12, 31.86], "jerusalem"], color: colors.redDeep, width: 10, label: { text: "PREFECT + EXTRA TROOPS", dx: -200, dy: -70 } }]}
        />
      ),
    },
    {
      from: s("c4_07", 0.35),
      enter: "zoom",
      el: (
        <TerrainShot
          region="jerusalem"
          keys={[
            { t: s("c4_07", 0.35), target: "templeMount", dist: 2.0, az: 200, el: 30 },
            { t: W("c4_07", "Antonia"), target: "antonia", dist: 0.95, az: 212, el: 26 },
            { t: B("c4_08").end + 0.5, target: "antonia", dist: 0.7, az: 228, el: 22 },
          ]}
          areas={[{ at: s("c4_07", 0.1), poly: TEMPLE_PLATFORM, fill: "rgba(201,154,46,0.35)", stroke: "#f2c55c" }]}
          pins={[
            { at: W("c4_07", "Antonia"), p: "antonia", label: "ANTONIA FORTRESS", side: "left", color: colors.redDeep },
            { at: s("c4_07", 0.1), p: "templeMount", label: "TEMPLE COURTS", side: "right", size: 0.75, out: W("c4_07", "Antonia") - 0.2 },
          ]}
          beacons={[{ at: W("c4_07", "Antonia"), p: "antonia", color: "#ff6b5a", height: 0.45, width: 0.35 }]}
        >
          <Hud label="NAMED AFTER" value="MARK ANTONY" at={W("c4_07", "Antony")} corner="tr" out={W("c4_08", "Josephus")} />
          <LowerThird at={W("c4_08", "soldiers")} text="ROMAN SOLDIERS ON THE PORTICO ROOFS" sub="Josephus, Jewish War 5.244" />
        </TerrainShot>
      ),
    },
    {
      from: s("c4_09", 0.3),
      enter: "flash",
      el: (
        <Kinetic
          tone="dark"
          bg="img/pc_temple_area.jpg"
          items={[
            { at: W("c4_09", "packed"), text: "A PACKED CITY", size: 110, y: 330 },
            { at: W("c4_09", "freedom"), text: "A FESTIVAL OF FREEDOM", size: 110, y: 500 },
            { at: W("c4_09", "Roman"), text: "ROMAN SOLDIERS WATCHING", size: 110, y: 670, color: "#ff8a7e" },
          ]}
        />
      ),
    },
    {
      from: s("c4_10", 0.35),
      enter: "zoom",
      el: (
        <TerrainShot
          region="jerusalem"
          keys={[
            { t: s("c4_10", 0.35), target: [35.245, 31.778], dist: 3.6, az: 260, el: 30 },
            { t: B("c4_10").end + 0.6, target: [35.238, 31.778], dist: 2.6, az: 255, el: 26 },
          ]}
          pins={[{ at: W("c4_10", "Olives"), p: "mountOfOlives", label: "MOUNT OF OLIVES", side: "top", size: 0.8 }]}
          routes={[{ at: W("c4_10", "enters"), dur: 2.4, pts: ["bethphage", "mountOfOlives", [35.239, 31.7782], [35.2373, 31.778], "templeMount"], color: colors.gold, width: 8, lift: 0.04 }]}
          labels={[{ at: s("c4_10", 0), p: [35.2378, 31.7745], text: "Kidron Valley", size: 26 }]}
        >
          <LowerThird at={W("c4_10", "donkey")} text="FROM THE EAST" sub="riding a donkey" />
        </TerrainShot>
      ),
    },
    {
      from: s("c4_11", 0.3),
      enter: "fade",
      el: (
        <QuoteShot
          beat="c4_11"
          text="Your king comes to you, humble, and riding on a donkey."
          source="ZECHARIAH 9:9"
          highlight={["king", "humble"]}
          bg="img/entry_schaufelein.jpg"
          size={84}
          lang={[{ text: "הוֹשִׁיעָה נָּא · HOSANNA = “SAVE US”", at: W("c4_11", "Hosanna") }]}
        />
      ),
    },
    {
      from: s("c4_12", 0.35),
      enter: "whip",
      el: (
        <MapShot
          cam={[
            { t: s("c4_12", 0.35), lon: 35.222, lat: 31.778, zoom: 14.35 },
            { t: B("c4_12").end, lon: 35.226, lat: 31.778, zoom: 14.6 },
          ]}
          under={(project) => {
            const d = WALLS.map((p, i) => `${i ? "L" : "M"}${project(p).join(",")}`).join("");
            return (
              <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
                <path d={d} fill="rgba(59,49,40,0.12)" stroke={colors.inkSoft} strokeWidth={5} strokeDasharray="3 6" />
              </svg>
            );
          }}
          routes={[
            { at: W("c4_12", "Pilate"), dur: 2.0, pts: [[35.172, 31.79], [35.2, 31.782], [35.2275, 31.777]], color: colors.redDeep, width: 12, label: { text: "PILATE · CAVALRY", dx: -260, dy: -70 } },
            { at: W("c4_12", "processions"), dur: 1.6, pts: [[35.262, 31.772], [35.2445, 31.7785], [35.237, 31.778]], color: colors.gold, width: 12, label: { text: "JESUS · A DONKEY", dx: 160, dy: 70 } },
          ]}
          notes={[{ at: W("c4_12", "kinds"), p: [35.232, 31.772], text: "two kinds of king?", dx: -180, dy: 120, size: 64 }]}
        >
          <LowerThird at={W("c4_12", "interpretation")} text="A SCHOLARLY INTERPRETATION" sub="e.g. Borg & Crossan, 'The Last Week'" />
        </MapShot>
      ),
    },
    {
      from: s("c4_13", 0.3),
      enter: "flash",
      el: (
        <PhotoShot
          src="img/moneychangers_rembrandt.jpg"
          focus={[0.45, 0.45]}
          zoom={[1.0, 1.09]}
          tag={{ text: "CHRIST DRIVING THE MONEY CHANGERS FROM THE TEMPLE", sub: "Rembrandt, 1635 · The Met" }}
          notes={[{ at: W("c4_14", "overturns"), x: 0.58, y: 0.08, text: "tables overturned!", size: 64, color: "#ff6b5a" }]}
          circles={[{ at: W("c4_14", "changers"), x: 0.4, y: 0.6, rx: 0.2, ry: 0.18 }]}
        >
          <Cue at={W("c4_14", "overturns")} sfx="boom" vol={0.5} />
        </PhotoShot>
      ),
    },
    {
      from: s("c4_15", 0.35),
      enter: "flash",
      el: (
        <Evidence
          kind="warning"
          no={4}
          title="THE TEMPLE WARNING"
          found="1871 · JERUSALEM"
          caption="Reconstruction for illustration · original in Istanbul Archaeology Museums"
          lines={[
            { at: W("c4_15", "Greek"), text: "“No foreigner may enter" },
            { at: W("c4_15", "barrier"), text: " within the barrier…" },
            { at: W("c4_15", "blame"), text: " whoever is caught" },
            { at: W("c4_15", "death"), text: " will have himself to blame" },
            { at: W("c4_15", "death") + 0.9, text: " for his death.”" },
          ]}
        />
      ),
    },
    {
      from: s("c4_16", 0.35),
      enter: "zoom",
      el: (
        <TerrainShot
          region="jerusalem"
          keys={[
            { t: s("c4_16", 0.35), target: "templeMount", dist: 2.2, az: 160, el: 34 },
            { t: B("c4_17").end, target: "templeMount", dist: 1.7, az: 185, el: 30 },
          ]}
          areas={[{ at: W("c4_16", "disturbance"), poly: TEMPLE_PLATFORM, fill: "rgba(200,48,42,0.35)", stroke: "#ff6b5a" }]}
          pins={[
            { at: W("c4_16", "Temple"), p: "templeMount", label: "TEMPLE COURTS", side: "right" },
            { at: W("c4_16", "fortress"), p: "antonia", label: "ANTONIA", side: "left", color: colors.redDeep },
          ]}
          beacons={[{ at: W("c4_16", "Passover"), p: "templeMount", color: "#ff5a3c", height: 0.6, width: 0.5 }]}
        >
          <LowerThird at={W("c4_16", "chief")} text="THE CHIEF PRIESTS" sub="“looking for a way to destroy him” — Mark 11:18" />
          <Hud label="AT STAKE" value="ROME PUNISHES EVERYONE" at={W("c4_17", "riot")} corner="tr" />
        </TerrainShot>
      ),
    },
    {
      from: s("c4_18", 0.3),
      enter: "fade",
      el: <QuoteShot beat="c4_18" text="It is better for one man to die for the people, than for the whole nation to perish." source="JOHN 11:50 · CAIAPHAS" highlight={["one", "man", "nation"]} tone="red" size={76} />,
    },
    {
      from: s("c4_19", 0.3),
      enter: "flash",
      el: (
        <Kinetic
          tone="dark"
          items={[{ at: W("c4_19", "clock"), text: "THE CLOCK IS TICKING", size: 120, y: 540 }]}
        >
          {Array.from({ length: 8 }, (_, i) => <Cue key={i} at={W("c4_19", "clock") + 0.3 + i * 0.5} sfx="tick" vol={0.7} />)}
        </Kinetic>
      ),
    },
  ],
};

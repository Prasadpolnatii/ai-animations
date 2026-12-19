import React from "react";
import { colors } from "../../theme";
import { ChapterDef } from "../Chapter";
import { Evidence } from "../shots/Evidence";
import { Kinetic, LowerThird, NightClock, QuoteShot } from "../shots/Graphics";
import { MapShot, MapPin, MapRoute } from "../shots/MapShot";
import { PhotoShot } from "../shots/PhotoShot";
import { Hud, TerrainShot } from "../shots/TerrainShot";
import {
  HASMONEAN_PALACE, R_ANTIPAS_TO_PILATE, R_CAIAPHAS_TO_PILATE, R_GETHSEMANE_TO_CAIAPHAS, R_PILATE_TO_ANTIPAS,
  R_SUPPER_TO_GETHSEMANE, TEMPLE_PLATFORM, WALLS,
} from "../geoData";
import { B, W } from "../time";
import { Projector } from "../../lib/geo";

const s = (id: string, lead = 0.3) => B(id).start - lead;

const CLOCK = () => [
  { t: s("c5_02", 0), hour: 18, label: "THU · 6 PM" },
  { t: W("c5_06", "dark"), hour: 22, label: "THU · ~10 PM" },
  { t: W("c5_09", "torches"), hour: 24, label: "MIDNIGHT" },
  { t: W("c5_11", "taken"), hour: 25, label: "FRI · ~1 AM" },
  { t: W("c5_14", "night"), hour: 27, label: "FRI · ~3 AM" },
  { t: W("c5_16", "dawn"), hour: 30, label: "FRI · DAWN" },
  { t: W("c5_20", "sends"), hour: 31, label: "FRI · ~7 AM" },
  { t: W("c5_26", "order"), hour: 33, label: "FRI · ~9 AM" },
];

const walls = (project: Projector, night = true) => {
  const d = WALLS.map((p, i) => `${i ? "L" : "M"}${project(p).join(",")}`).join("");
  const t = TEMPLE_PLATFORM.map((p, i) => `${i ? "L" : "M"}${project(p).join(",")}`).join("") + "Z";
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <path d={d} fill="rgba(59,49,40,0.10)" stroke={night ? "#2b2a3a" : colors.inkSoft} strokeWidth={6} strokeDasharray="3 7" />
      <path d={t} fill="rgba(201,154,46,0.25)" stroke={colors.gold} strokeWidth={3} />
    </svg>
  );
};

// A 2D night map of the city used through the chapter.
const CityNight: React.FC<{
  from: number; to: number; zoom?: [number, number]; center?: [number, number]; night?: [number, number][];
  pins?: MapPin[]; routes?: MapRoute[]; children?: React.ReactNode; notes?: React.ComponentProps<typeof MapShot>["notes"];
}> = ({ from, to, zoom = [15.5, 15.75], center = [35.2335, 31.7755], night = [[0, 1]], pins, routes, children, notes }) => (
  <MapShot
    cam={[
      { t: from, lon: center[0], lat: center[1], zoom: zoom[0] },
      { t: to, lon: center[0], lat: center[1] + 0.0005, zoom: zoom[1] },
    ]}
    drift={0}
    night={night}
    under={(p) => walls(p)}
    pins={pins}
    routes={routes?.map((r) => ({ color: "#ffb347", ...r }))}
    notes={notes?.map((n) => ({ color: "#ffd86b", ...n }))}
  >
    <NightClock keys={CLOCK()} />
    {children}
  </MapShot>
);

export const C5: ChapterDef = {
  id: "c5",
  kicker: "THURSDAY NIGHT → FRIDAY",
  shots: [
    {
      from: s("c5_01", 0.5),
      enter: "burn",
      el: (
        <CityNight
          from={s("c5_01", 0.5)}
          to={B("c5_03").end}
          zoom={[13.8, 15.4]}
          night={[[s("c5_01", 0.5), 0.15], [W("c5_03", "evening"), 0.85]]}
          pins={[
            { at: s("c5_01", 0.2), p: "templeMount", label: "TEMPLE", side: "right", size: 0.7, sfx: null },
            { at: W("c5_03", "upper"), p: "upperRoom", label: "UPPER ROOM?", sub: "traditional site · Mount Zion", side: "left" },
          ]}
        />
      ),
    },
    {
      from: s("c5_04", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/lastsupper_ugolino.jpg"
          focus={[0.5, 0.35]}
          grade="warm"
          tag={{ text: "THE LAST SUPPER", sub: "Ugolino da Siena, c. 1325–30 · The Met" }}
        >
          <LowerThird at={W("c5_04", "body")} text="“THIS IS MY BODY”" sub="Mark 14:22" />
        </PhotoShot>
      ),
    },
    {
      from: s("c5_05", 0.3),
      enter: "blur",
      el: (
        <PhotoShot
          src="img/lastsupper_koninck.jpg"
          focus={[0.55, 0.45]}
          grade="night"
          tag={{ text: "THE LAST SUPPER", sub: "Philips Koninck, late 1650s · The Met" }}
          notes={[{ at: W("c5_05", "betray"), x: 0.08, y: 0.1, text: "“one of you will betray me”", size: 58 }]}
        />
      ),
    },
    {
      from: s("c5_06", 0.3),
      enter: "fade",
      el: (
        <CityNight
          from={s("c5_06", 0.3)}
          to={B("c5_06").end}
          zoom={[15.35, 15.6]}
          center={[35.235, 31.7755]}
          pins={[
            { at: s("c5_06", 0.1), p: "upperRoom", label: "UPPER ROOM", side: "left", size: 0.7, sfx: null },
            { at: W("c5_06", "Gethsemane"), p: "gethsemane", label: "GETHSEMANE", sub: "“oil press”", side: "right" },
          ]}
          routes={[{ at: W("c5_06", "leave"), dur: 3.4, pts: R_SUPPER_TO_GETHSEMANE }]}
          notes={[{ at: W("c5_06", "Kidron"), p: [35.2378, 31.7745], text: "Kidron Valley", dx: 30, dy: 10, size: 46 }]}
        />
      ),
    },
    {
      from: s("c5_07", 0.35),
      enter: "zoom",
      el: (
        <TerrainShot
          region="jerusalem"
          mood="night"
          keys={[
            { t: s("c5_07", 0.35), target: "gethsemane", dist: 2.6, az: 95, el: 26 },
            { t: W("c5_07", "Bethany"), target: [35.255, 31.775], dist: 4.2, az: 100, el: 24 },
            { t: B("c5_07").end + 0.5, target: [35.27, 31.77], dist: 6.5, az: 100, el: 22 },
          ]}
          fog={[3, 14]}
          pins={[
            { at: s("c5_07", 0.1), p: "gethsemane", label: "GETHSEMANE", side: "left", size: 0.8 },
            { at: W("c5_07", "Bethany"), p: "bethany", label: "BETHANY", side: "right", size: 0.75 },
          ]}
          routes={[{ at: W("c5_07", "escape"), dur: 2.0, pts: ["gethsemane", "mountOfOlives", "bethany", [35.3, 31.765]], dashed: true, lift: 0.04 }]}
          labels={[{ at: W("c5_07", "desert"), p: [35.295, 31.775], text: "→ the desert · Jericho", size: 30 }]}
        >
          <Hud label="ESCAPE ROUTE" value="< 1 HOUR AWAY" at={W("c5_07", "hour")} corner="br" />
        </TerrainShot>
      ),
    },
    {
      from: s("c5_08", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/agony_durer.jpg"
          layout="right"
          grade="night"
          focus={[0.5, 0.55]}
          tag={{ text: "THE AGONY IN THE GARDEN", sub: "Albrecht Dürer, 1515 · The Met" }}
          panel={
            <Kinetic
              shake={false}
              tone="night"
              items={[
                { at: W("c5_08", "stays"), text: "HE STAYS.", size: 120, x: 400, y: 420 },
                { at: W("c5_08", "sweat"), text: "“sweat like drops of blood”", size: 52, x: 400, y: 560, font: "hand", style: "rise", color: "#ffd86b" },
                { at: W("c5_08", "blood") + 0.3, text: "— LUKE 22:44", size: 34, x: 400, y: 640, style: "rise", color: colors.gold },
              ]}
            />
          }
        />
      ),
    },
    {
      from: s("c5_09", 0.4),
      enter: "flash",
      el: (
        <PhotoShot
          src="img/betrayal_bartolomeo.jpg"
          focus={[0.5, 0.45]}
          zoom={[1.0, 1.08]}
          grade="night"
          tag={{ text: "THE BETRAYAL OF CHRIST", sub: "Bartolomeo di Tommaso, c. 1445–50 · The Met" }}
          notes={[{ at: W("c5_09", "kiss"), x: 0.4, y: 0.08, text: "a kiss", size: 70, color: "#ff6b5a" }]}
          title={{ text: "SCATTERED", at: W("c5_10", "scatter"), size: 160 }}
        >
          <NightClock keys={CLOCK()} />
        </PhotoShot>
      ),
    },
    {
      from: s("c5_11", 0.35),
      enter: "whip",
      el: (
        <CityNight
          from={s("c5_11", 0.35)}
          to={B("c5_11").end}
          pins={[
            { at: s("c5_11", 0.1), p: "gethsemane", label: "GETHSEMANE", side: "right", size: 0.7, sfx: null },
            { at: W("c5_11", "priest"), p: "caiaphas", label: "HIGH PRIEST'S HOUSE", sub: "traditional site", side: "left" },
          ]}
          routes={[{ at: W("c5_11", "taken"), dur: 2.6, pts: R_GETHSEMANE_TO_CAIAPHAS }]}
          notes={[{ at: W("c5_11", "Annas"), p: "caiaphas", text: "first: Annas", dx: -200, dy: 60, size: 54 }]}
        />
      ),
    },
    {
      from: s("c5_12", 0.35),
      enter: "flash",
      el: (
        <Evidence
          kind="ossuary"
          no={5}
          title="THE CAIAPHAS OSSUARY"
          found="1990 · JERUSALEM"
          caption="Reconstruction for illustration · original in the Israel Museum"
          lines={[
            { at: W("c5_12", "carved"), text: "Aramaic inscription:" },
            { at: W("c5_12", "Joseph"), text: "“Yehosef bar Qayafa”" },
            { at: W("c5_12", "Caiaphas"), text: "= Joseph, son of Caiaphas" },
            { at: W("c5_12", "belonged"), text: "a high priest's family tomb" },
          ]}
        />
      ),
    },
    {
      from: s("c5_13", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/denial_caravaggio.jpg"
          focus={[0.55, 0.4]}
          zoom={[1.0, 1.08]}
          grade="none"
          tag={{ text: "THE DENIAL OF SAINT PETER", sub: "Caravaggio, 1610 · The Met" }}
          title={{ text: "× 3", sub: "“I DON'T KNOW HIM”", at: W("c5_13", "denies"), out: W("c5_13", "rooster") - 0.2, size: 170 }}
        >
          <LowerThird at={W("c5_13", "rooster")} text="THE ROOSTER CROWS" sub="Mark 14:72" />
        </PhotoShot>
      ),
    },
    {
      from: s("c5_14", 0.3),
      enter: "tear",
      el: (
        <Kinetic
          tone="night"
          items={[
            { at: W("c5_14", "accuse"), text: "THE CHARGES", size: 80, y: 280, color: colors.gold },
            { at: W("c5_14", "Temple"), text: "1 · THREATENING THE TEMPLE", size: 64, y: 450, style: "type", font: "type" },
            { at: W("c5_14", "Messiah"), text: "2 · CLAIMING TO BE MESSIAH", size: 64, y: 560, style: "type", font: "type" },
          ]}
        >
          <NightClock keys={CLOCK()} />
        </Kinetic>
      ),
    },
    {
      from: s("c5_15", 0.3),
      enter: "flash",
      el: (
        <Kinetic
          tone="red"
          items={[
            { at: W("c5_15", "problem"), text: "THE PROBLEM", size: 80, y: 300, color: colors.gold },
            { at: W("c5_15", "execution"), text: "NO EXECUTIONS WITHOUT ROME", size: 96, y: 480 },
            { at: W("c5_15", "governor"), text: "“It is not lawful for us to put anyone to death.” — John 18:31", size: 44, y: 640, style: "rise", font: "hand" },
          ]}
        />
      ),
    },
    {
      from: s("c5_16", 0.3),
      enter: "whip",
      el: (
        <CityNight
          from={s("c5_16", 0.3)}
          to={B("c5_17").end}
          center={[35.231, 31.7765]}
          night={[[s("c5_16", 0.3), 0.85], [B("c5_17").end, 0.25]]}
          pins={[
            { at: s("c5_16", 0.1), p: "caiaphas", label: "HIGH PRIEST", side: "left", size: 0.7, sfx: null },
            { at: W("c5_17", "Antonia"), p: "antonia", label: "ANTONIA", sub: "traditional", side: "right", size: 0.75 },
            { at: W("c5_17", "palace"), p: "herodsPalace", label: "HEROD'S PALACE", sub: "likely praetorium", side: "left" },
          ]}
          routes={[{ at: W("c5_16", "Pilate"), dur: 2.0, pts: R_CAIAPHAS_TO_PILATE }]}
          notes={[{ at: W("c5_17", "traditional"), p: "antonia", text: "where the Via Dolorosa starts today", dx: -300, dy: 70, size: 44 }]}
        />
      ),
    },
    {
      from: s("c5_18", 0.3),
      enter: "fade",
      el: <QuoteShot beat="c5_18" text="Are you the king of the Jews?" source="MARK 15:2 · PILATE" highlight={["king"]} bg="img/pilate_durer.jpg" size={104} />,
    },
    {
      from: s("c5_19", 0.3),
      enter: "flash",
      el: (
        <Kinetic
          tone="red"
          items={[
            { at: W("c5_19", "king"), text: "KING ≠ APPOINTED BY CAESAR", size: 84, y: 330 },
            { at: W("c5_19", "rebel"), text: "= REBEL", size: 150, y: 510, color: colors.gold },
            { at: W("c5_19", "punishment"), text: "PUNISHMENT: THE CROSS", size: 84, y: 700 },
          ]}
        />
      ),
    },
    {
      from: s("c5_20", 0.35),
      enter: "whip",
      el: (
        <CityNight
          from={s("c5_20", 0.35)}
          to={B("c5_22").end}
          center={[35.2305, 31.7762]}
          zoom={[16.3, 16.55]}
          night={[[0, 0.15]]}
          pins={[
            { at: s("c5_20", 0.1), p: "herodsPalace", label: "PILATE", side: "left", sfx: null },
            { at: W("c5_20", "Antipas"), p: HASMONEAN_PALACE, label: "HEROD ANTIPAS", sub: "in town for Passover", side: "right", color: "#2f6f5f" },
          ]}
          routes={[
            { at: W("c5_20", "sends"), dur: 1.4, pts: R_PILATE_TO_ANTIPAS, curve: 0.2 },
            { at: W("c5_21", "back"), dur: 1.4, pts: R_ANTIPAS_TO_PILATE, color: "#ff8a5a" },
          ]}
          notes={[
            { at: W("c5_21", "split"), p: HASMONEAN_PALACE, text: "Galilee = Antipas's problem", dx: -40, dy: 70, size: 48 },
            { at: W("c5_22", "friends"), p: "herodsPalace", text: "…and then: friends", dx: -60, dy: -150, size: 60 },
          ]}
        />
      ),
    },
    {
      from: s("c5_23", 0.35),
      enter: "tear",
      el: (
        <Kinetic
          tone="dark"
          items={[
            { at: W("c5_23", "custom"), text: "A FESTIVAL CUSTOM", size: 64, y: 400, color: colors.gold, out: W("c5_23", "choice") - 0.15 },
            { at: W("c5_23", "releasing"), text: "RELEASE ONE PRISONER", size: 120, y: 550, out: W("c5_23", "choice") - 0.15 },
            { at: W("c5_23", "choice"), text: "THE CHOICE", size: 64, y: 230, color: colors.gold },
            { at: W("c5_23", "Jesus"), text: "JESUS", size: 150, x: 560, y: 520, strike: W("c5_24", "Barabbas") - 0.1 },
            { at: W("c5_23", "Barabbas"), text: "BARABBAS", size: 150, x: 1360, y: 520, color: "#ff8a7e" },
            { at: W("c5_23", "uprising"), text: "arrested after an uprising", size: 48, x: 1360, y: 640, font: "hand", style: "rise" },
          ]}
        />
      ),
    },
    {
      from: s("c5_25", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/eccehomo_carracci.jpg"
          layout="left"
          grade="warm"
          focus={[0.5, 0.35]}
          tag={{ text: "ECCE HOMO", sub: "Agostino Carracci, 1587 · The Met" }}
          panel={
            <Kinetic
              shake={false}
              items={[
                { at: W("c5_25", "flogged"), text: "FLOGGED", size: 100, x: 380, y: 340 },
                { at: W("c5_25", "thorns"), text: "a crown of thorns", size: 58, x: 380, y: 470, font: "hand", style: "rise" },
                { at: W("c5_25", "purple"), text: "a purple cloak", size: 58, x: 380, y: 560, font: "hand", style: "rise" },
                { at: W("c5_25", "mock"), text: "“HAIL, KING”", size: 80, x: 380, y: 680, style: "rise", color: "#ff8a7e" },
              ]}
            />
          }
        />
      ),
    },
    {
      from: s("c5_26", 0.25),
      enter: "flash",
      el: (
        <Kinetic tone="red" items={[{ at: W("c5_26", "order"), text: "CRUCIFY", size: 260, y: 540, font: "display" }]}>
          <NightClock keys={CLOCK()} />
        </Kinetic>
      ),
    },
    {
      from: s("c5_27", 0.35),
      enter: "whip",
      el: (
        <CityNight
          from={s("c5_27", 0.35)}
          to={B("c5_27").end}
          center={[35.234, 31.7758]}
          zoom={[15.45, 15.6]}
          night={[[0, 0.1]]}
          routes={[
            { at: W("c5_27", "Gethsemane"), dur: 0.9, pts: R_GETHSEMANE_TO_CAIAPHAS, sfx: null },
            { at: W("c5_27", "priest"), dur: 0.7, pts: R_CAIAPHAS_TO_PILATE, sfx: null },
            { at: W("c5_27", "Pilate"), dur: 0.6, pts: R_PILATE_TO_ANTIPAS, sfx: null },
            { at: W("c5_27", "Herod"), dur: 0.6, pts: R_ANTIPAS_TO_PILATE, color: "#ff8a5a", sfx: null },
          ]}
          pins={[
            { at: W("c5_27", "Gethsemane"), p: "gethsemane", label: "GETHSEMANE", side: "right", size: 0.65 },
            { at: W("c5_27", "priest"), p: "caiaphas", label: "HIGH PRIEST", side: "left", size: 0.65 },
            { at: W("c5_27", "Pilate"), p: "herodsPalace", label: "PILATE", side: "left", size: 0.65 },
            { at: W("c5_27", "Herod"), p: HASMONEAN_PALACE, label: "ANTIPAS", side: "top", size: 0.65 },
          ]}
        >
          <Hud label="SLEEP" value="NONE" at={W("c5_27", "sleep")} corner="bl" />
        </CityNight>
      ),
    },
    {
      from: s("c5_28", 0.3),
      enter: "fade",
      el: (
        <PhotoShot
          src="img/cross_schongauer.jpg"
          focus={[0.45, 0.45]}
          zoom={[1.0, 1.1]}
          grade="warm"
          tag={{ text: "CHRIST CARRYING THE CROSS", sub: "Martin Schongauer, c. 1475–80 · The Met" }}
        />
      ),
    },
  ],
};

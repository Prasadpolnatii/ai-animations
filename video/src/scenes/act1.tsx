/** Act I: Chapter 2 (Black Obelisk) and Chapter 3 (Tel Dan Stele). */
import React from "react";
import { C, F } from "../theme";
import { ScriptedScene } from "../components/scene";
import { MapView, P2, PLACES } from "../components/MapView";
import { Kicker, Photo, Plate, Reveal } from "../components/primitives";
import { Chip, Compare, ObjectLabel } from "../components/editorial";
import { LeftShade, LetterReveal, NoteList, Statement } from "../components/cards";
import { VoiceBadge } from "../components/VoiceBadge";

export const Ch02BlackObelisk: React.FC = () => (
  <ScriptedScene
    id="ch02_black_obelisk"
    shots={[
      {
        at: 0,
        name: "Map · flight to Nimrud",
        render: (r) => (
          <MapView
            highlights={[{ region: "israel", inF: 0, outF: r("the most feared empire") }, { region: "assyria", inF: r("assyria") }]}
            cams={[
              { f: 0, lon: 35.6, lat: 32.4, zoom: 6.5 },
              { f: r("the most feared empire"), lon: 39.6, lat: 34.4, zoom: 2.3 },
              { f: r("at nimrud"), lon: 42.6, lat: 35.6, zoom: 4.6 },
            ]}
            labels={[
              { text: "Samaria", lon: P2.samaria[0], lat: P2.samaria[1], kind: "city", inF: 0 },
              { text: "Israel", lon: PLACES.israel[0], lat: PLACES.israel[1] + 0.3, kind: "region", inF: 0, outF: r("the most feared empire") },
              { text: "Assyria", lon: 43.2, lat: 36.9, kind: "region", inF: r("assyria") },
              { text: "Nimrud", lon: P2.nimrud[0], lat: P2.nimrud[1], kind: "city", inF: r("at nimrud") },
              { text: "Iraq (today)", lon: 43.8, lat: 34.6, kind: "modern", inF: r("in modern iraq") },
            ]}
          />
        ),
      },
      {
        at: "uncovered a black stone pillar",
        name: "The Black Obelisk",
        render: (r) => (
          <>
            <Plate id="obelisk" box={{ left: 1040, top: 70, width: 620, height: 940 }} zoom={[1.0, 1.06]} />
            <ObjectLabel inF={10} title="Black Obelisk" meta="Shalmaneser III · c. 825 BC · British Museum" voice="enemy" origin="Assyria" />
            <Chip inF={r("five rows")} style={{ left: 120, top: 130 }}>Five rows of tribute, on all four sides</Chip>
          </>
        ),
      },
      {
        at: "in the second row",
        name: "Jehu's tribute panel",
        render: (r) => (
          <>
            <Photo id="jehu" from={{ x: 45, y: 40, s: 1.05 }} to={{ x: 36, y: 42, s: 1.3 }} />
            <Chip inF={r("a man lies")} outF={r("the tribute of jehu") - 16} style={{ left: 120, top: 130 }}>2nd row: a man face-down at the emperor's feet</Chip>
          </>
        ),
      },
      {
        at: "jehu the king of israel",
        name: "Only image of a king of Israel",
        render: (r) => (
          <>
            <Photo id="jehu" from={{ x: 36, y: 42, s: 1.3 }} to={{ x: 33, y: 44, s: 1.42 }} />
            <LeftShade strength={0.75} />
            <Statement inF={r("this is the only known image")} kicker="The only known image" text="A king of Israel — or his envoy — bowing in the dirt" size={70} width={900} />
          </>
        ),
      },
      {
        at: "but notice something strange",
        name: "Son of Omri?",
        render: (r) => (
          <Compare
            kicker="Notice something strange"
            title="“Jehu, son of Omri”?"
            left={{ inF: r("the caption calls jehu"), badge: <VoiceBadge voice="enemy" origin="Assyria" size={20} />, text: "Calls Jehu “son of Omri.”" }}
            right={{ inF: r("in the bible jehu"), badge: <Kicker size={22}>The Bible · 2 Kings 9–10</Kicker>, text: "Jehu wiped out Omri's whole family." }}
            footer={{ inF: r("to assyria israel was simply"), text: "To Assyria, Israel was simply “the house of Omri.”" }}
          />
        ),
      },
      {
        at: "honesty check",
        name: "Honesty check",
        render: (r) => (
          <>
            <Photo id="jehu" grade="dim" from={{ x: 40, y: 45, s: 1.2 }} to={{ x: 40, y: 45, s: 1.28 }} />
            <LeftShade />
            <NoteList
              kicker="Honesty check"
              items={[
                { inF: r("the bible never mentions"), text: "The Bible never mentions Jehu's tribute to Assyria", mark: "cross" },
                { inF: r("scholars still debate"), text: "Jehu himself — or his ambassador? Still debated", mark: "q" },
              ]}
            />
          </>
        ),
      },
      {
        at: "the same emperor left another inscription",
        name: "Shalmaneser III statue",
        render: (r) => (
          <>
            <Plate id="shalmaneser_statue" box={{ left: 1060, top: 70, width: 620, height: 940 }} zoom={[1.0, 1.05]} />
            <ObjectLabel inF={10} title="Statue of Shalmaneser III" meta="from Assur · Istanbul Archaeology Museums" voice="enemy" origin="Assyria" />
            <Chip inF={r("a change of king in damascus")} style={{ left: 120, top: 130 }}>A change of king in Damascus</Chip>
          </>
        ),
      },
      {
        at: "that's how assyria described",
        name: "Son of a nobody",
        render: () => (
          <>
            <Photo id="shalmaneser_statue" grade="dim" from={{ x: 50, y: 30, s: 1.25 }} to={{ x: 50, y: 32, s: 1.35 }} />
            <LeftShade />
            <Statement kicker="Assyrian for: a usurper" text="“Son of a nobody”" sub="A man with no royal blood" size={110} italic />
          </>
        ),
      },
      {
        at: "now open second kings chapter eight",
        name: "Map · Damascus",
        render: (r) => (
          <MapView
            highlights={[{ region: "aram", inF: r("damascus") }, { region: "israel", inF: 10 }]}
            cams={[{ f: 0, lon: 37.3, lat: 33.0, zoom: 7 }, { f: 300, lon: 37.3, lat: 33.0, zoom: 7.8 }]}
            labels={[
              { text: "Damascus", lon: P2.damascus[0], lat: P2.damascus[1], kind: "city", inF: r("damascus") },
              { text: "Aram", lon: 36.9, lat: 33.95, kind: "region", inF: r("damascus") },
              { text: "Samaria", lon: P2.samaria[0], lat: P2.samaria[1], kind: "city", inF: 10 },
              { text: "Israel", lon: 35.25, lat: 32.6, kind: "region", inF: 10 },
            ]}
          />
        ),
      },
      {
        at: "an enemy empire hundreds",
        name: "Same picture",
        render: () => (
          <>
            <Photo id="shalmaneser_statue" grade="dim" from={{ x: 50, y: 40, s: 1.15 }} to={{ x: 50, y: 40, s: 1.22 }} />
            <LeftShade />
            <Statement kicker="Two sources, one picture" text="Hazael was no prince. He grabbed the throne." size={84} />
          </>
        ),
      },
      {
        at: "one small note",
        name: "Hadad-ezer / Ben-Hadad",
        render: (r) => (
          <>
            <Photo id="shalmaneser_statue" grade="dim" from={{ x: 50, y: 40, s: 1.22 }} to={{ x: 50, y: 40, s: 1.3 }} />
            <LeftShade />
            <NoteList
              kicker="One small note"
              items={[
                { inF: r("assyria calls the old king"), text: "Assyria: the old king is “Hadad-ezer”" },
                { inF: r("while the bible calls him"), text: "The Bible: “Ben-Hadad” — scholars still discuss why", mark: "q" },
                { inF: r("but remember the name hazael"), text: "Remember the name Hazael…" },
              ]}
            />
          </>
        ),
      },
    ]}
  />
);

const LETTERS = [
  { glyph: "𐤁", latin: "B" },
  { glyph: "𐤉", latin: "Y" },
  { glyph: "𐤕", latin: "T" },
  { glyph: "𐤃", latin: "D" },
  { glyph: "𐤅", latin: "W" },
  { glyph: "𐤃", latin: "D" },
];

export const Ch03TelDan: React.FC = () => (
  <ScriptedScene
    id="ch03_tel_dan"
    shots={[
      {
        at: 0,
        name: "Map · Tel Dan",
        render: (r) => (
          <>
            <MapView
              highlights={[{ region: "israel", inF: r("tel dan") }, { region: "aram", inF: r("mount hermon") }]}
              cams={[{ f: 0, lon: 36.0, lat: 33.05, zoom: 8 }, { f: r("gila cook") + 20, lon: 35.95, lat: 33.15, zoom: 11 }]}
              labels={[
                { text: "Tel Dan", lon: P2.dan[0], lat: P2.dan[1], kind: "city", inF: r("tel dan") },
                { text: "Mt Hermon", lon: P2.hermon[0], lat: P2.hermon[1], kind: "city", inF: r("mount hermon") },
                { text: "Damascus", lon: P2.damascus[0], lat: P2.damascus[1], kind: "city", inF: 20 },
                { text: "Sea of Galilee", lon: P2.galilee[0], lat: P2.galilee[1], kind: "water", inF: 20 },
              ]}
            />
            <Reveal inF={140} style={{ position: "absolute", left: 120, top: 120 }}>
              <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 92, color: C.ink, lineHeight: 1, textShadow: "0 2px 16px #000" }}>July 1993</div>
              <Kicker size={26} style={{ marginTop: 16 }}>Tel Dan · the far north of Israel</Kicker>
            </Reveal>
          </>
        ),
      },
      {
        at: "gila cook",
        name: "The city gate",
        render: (r) => (
          <>
            <Photo id="teldan_gate" from={{ x: 40, y: 55, s: 1.05 }} to={{ x: 55, y: 60, s: 1.18 }} />
            <Chip inF={r("near the city gate")} style={{ left: 120, top: 130 }}>Tel Dan · the city gate</Chip>
          </>
        ),
      },
      {
        at: "a piece of black basalt",
        name: "Tel Dan Stele",
        render: (r) => (
          <>
            <Plate id="teldan_stele" box={{ left: 760, top: 110, width: 1060, height: 720 }} zoom={[1.0, 1.06]} />
            <ObjectLabel inF={r("victory inscription")} title="Tel Dan Stele" meta="9th century BC · Old Aramaic · Israel Museum, Jerusalem" voice="enemy" origin="Aram-Damascus" />
            <Chip inF={r("most scholars attribute")} style={{ left: 120, top: 130 }}>Most scholars: Hazael's victory stone</Chip>
          </>
        ),
      },
      {
        at: "and on one line",
        name: "B-Y-T-D-W-D",
        render: (r) => (
          <>
            <Photo id="teldan_stele" grade="dim" from={{ x: 55, y: 50, s: 1.3 }} to={{ x: 55, y: 50, s: 1.4 }} />
            <LetterReveal
              letters={LETTERS.map((l, k) => ({ ...l, f: r("b y t d w d", { token: k }) }))}
              font={F.phoenician}
              readingF={r("beit david")}
              reading="Beit David · “the House of David”"
              note="Six letters run together as one name"
            />
          </>
        ),
      },
      {
        at: "for years some scholars",
        name: "Earliest reference to David",
        render: (r) => (
          <>
            <Photo id="teldan_stele" grade="dim" from={{ x: 40, y: 50, s: 1.1 }} to={{ x: 45, y: 50, s: 1.2 }} />
            <LeftShade />
            <Statement inF={6} kicker="Was David a legend?" text="An enemy king, about 150 years later, names David's dynasty" size={70} />
            <Reveal inF={r("it is the earliest")} style={{ position: "absolute", left: 120, bottom: 140, width: 1000 }}>
              <div style={{ fontFamily: F.sans, fontWeight: 400, fontSize: 34, color: C.brass }}>
                The earliest widely accepted reference to David outside the Bible
              </div>
            </Reveal>
          </>
        ),
      },
      {
        at: "but here's a problem",
        name: "The problem",
        render: () => <Photo id="teldan_stele" grade="dim" from={{ x: 50, y: 50, s: 1.15 }} to={{ x: 50, y: 50, s: 1.25 }} />,
      },
      {
        at: "some of those names are broken",
        name: "Restored names",
        render: (r) => (
          <>
            <Photo id="teldan_stele" grade="dim" from={{ x: 55, y: 50, s: 1.25 }} to={{ x: 58, y: 50, s: 1.32 }} />
            <LeftShade />
            <NoteList
              items={[
                { inF: 6, text: "Some of the names are broken and restored by scholars", mark: "q" },
                { inF: r("hazael is taking the credit"), text: "If read right: Hazael takes credit for killing both kings" },
                { inF: r("the bible in second kings"), text: "2 Kings 9: it was Jehu who killed them both" },
              ]}
              top={300}
            />
          </>
        ),
      },
      {
        at: "so who's telling the truth",
        name: "Who's telling the truth",
        render: (r) => (
          <Compare
            kicker="Who's telling the truth?"
            title="One victory, two claimants"
            left={{ inF: r("some scholars think jehu"), badge: <VoiceBadge voice="enemy" origin="Hazael" size={20} />, text: "Jehu as Hazael's ally — so Hazael claimed the win." }}
            right={{ inF: r("others simply call it"), badge: <Kicker size={22}>Other scholars</Kicker>, text: "Royal propaganda: kings claimed every victory." }}
          />
        ),
      },
      {
        at: "either way an enemy king",
        name: "Verdict",
        render: () => (
          <>
            <Photo id="teldan_stele" grade="dim" from={{ x: 40, y: 50, s: 1.05 }} to={{ x: 40, y: 50, s: 1.12 }} />
            <LeftShade />
            <Statement text="An enemy king named the House of David — and disagreed on one detail." size={64} width={980} />
          </>
        ),
      },
    ]}
  />
);

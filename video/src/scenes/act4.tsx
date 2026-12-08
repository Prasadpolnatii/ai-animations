/** Act IV: Chapters 11–14 and the Outro. */
import React from "react";
import { AbsoluteFill } from "remotion";
import { C, F } from "../theme";
import { ScriptedScene } from "../components/scene";
import { MapView, P2 } from "../components/MapView";
import { Kicker, Photo, Plate, Reveal } from "../components/primitives";
import { Chip, GlyphCard, ObjectLabel, Tile } from "../components/editorial";
import { EndCard, HeelDiagram, InscriptionCard, LeftShade, NoteList, RecapWall, SourceCard, Statement, YearsBar } from "../components/cards";

const Dark: React.FC = () => <AbsoluteFill style={{ background: `radial-gradient(ellipse at 40% 45%, #1b1814, ${C.bg} 70%)` }} />;

export const Ch11Scrolls: React.FC = () => (
  <ScriptedScene
    id="ch11_dead_sea_scrolls"
    shots={[
      {
        at: 0,
        name: "Qumran caves",
        render: () => <Photo id="qumran_cave" from={{ x: 50, y: 45, s: 1.05 }} to={{ x: 45, y: 40, s: 1.2 }} />,
      },
      {
        at: "eleven caves",
        name: "Map · Qumran",
        render: () => (
          <MapView
            cams={[{ f: 0, lon: 35.75, lat: 31.65, zoom: 13 }, { f: 200, lon: 35.75, lat: 31.65, zoom: 14 }]}
            labels={[
              { text: "Qumran", lon: P2.qumran[0], lat: P2.qumran[1], kind: "city", inF: 0 },
              { text: "Jerusalem", lon: P2.jerusalem[0], lat: P2.jerusalem[1], kind: "city", inF: 10 },
              { text: "Dead Sea", lon: 35.5, lat: 31.45, kind: "water", inF: 0 },
            ]}
          />
        ),
      },
      {
        at: "four of the very first scrolls",
        name: "The 1954 ad",
        render: (r) => (
          <>
            <Dark />
            <NoteList
              kicker="Four of the very first scrolls"
              items={[
                { inF: 8, text: "Bought by an archbishop in Jerusalem" },
                { inF: r("who later took them"), text: "Taken to the United States" },
                { inF: r("on the first of june"), text: "1 June 1954 · an advertisement in The Wall Street Journal" },
              ]}
            />
          </>
        ),
      },
      {
        at: "the oldest biblical manuscripts in the world",
        name: "Miscellaneous items",
        render: () => (
          <>
            <Dark />
            <Statement text="The oldest biblical manuscripts in the world…" sub="…listed under “Miscellaneous Items for Sale.”" size={72} />
          </>
        ),
      },
      {
        at: "the israeli archaeologist",
        name: "Yadin buys all four",
        render: (r) => (
          <>
            <Dark />
            <Statement kicker="Yigael Yadin, through an American middleman" text="All four, for Israel" sub="$250,000" subF={r("250000 dollars")} size={100} />
          </>
        ),
      },
      {
        at: "one of those four",
        name: "Great Isaiah Scroll pan",
        render: (r) => (
          <>
            <Photo id="isaiah_pan" from={{ x: 0, y: 18, s: 1.75 }} to={{ x: 100, y: 18, s: 1.75 }} />
            <ObjectLabel inF={r("about twenty four feet")} title="Great Isaiah Scroll (1QIsaᵃ)" meta="c. 2nd century BC · all 66 chapters · Israel Museum" voice="judah" origin="Qumran" />
          </>
        ),
      },
      {
        at: "before qumran the oldest",
        name: "A thousand years older",
        render: (r) => (
          <>
            <Dark />
            <YearsBar
              title="Isaiah in Hebrew: the oldest complete copies"
              a={{ year: "c. 2nd century BC", label: "Great Isaiah Scroll, Qumran", inF: r("this scroll was") }}
              b={{ year: "c. AD 1000", label: "Oldest complete copies before Qumran", inF: 8 }}
              gap={{ text: "≈ 1,000 years older", inF: r("about a thousand years older") }}
            />
          </>
        ),
      },
      {
        at: "so did the text change",
        name: "Remarkably little",
        render: (r) => (
          <>
            <Photo id="isaiah_pan" grade="dim" from={{ x: 30, y: 18, s: 1.8 }} to={{ x: 40, y: 18, s: 1.9 }} />
            <LeftShade />
            <NoteList
              kicker="Did the text change?"
              items={[
                { inF: r("remarkably little"), text: "Remarkably little", mark: "check" },
                { inF: r("there are differences"), text: "Differences: mostly spelling, small wording changes", mark: "q" },
                { inF: r("but the book is the same book"), text: "The same book", mark: "check" },
              ]}
            />
          </>
        ),
      },
      {
        at: "that includes isaiah chapter fifty three",
        name: "Isaiah 53",
        render: () => (
          <>
            <Photo id="isaiah_53" from={{ x: 30, y: 50, s: 1.1 }} to={{ x: 25, y: 55, s: 1.3 }} />
            <Chip inF={10} style={{ left: 120, top: 130 }}>Isaiah 53, in the Great Isaiah Scroll</Chip>
          </>
        ),
      },
      {
        at: "and luke chapter four",
        name: "Luke 4",
        render: () => <Photo id="isaiah_pan" grade="dim" from={{ x: 20, y: 18, s: 1.8 }} to={{ x: 35, y: 18, s: 1.9 }} />,
      },
      {
        at: "this isn't an enemy record",
        name: "Jewish scribes",
        render: () => (
          <>
            <Photo id="isaiah_53" grade="dim" from={{ x: 50, y: 50, s: 1.15 }} to={{ x: 50, y: 50, s: 1.25 }} />
            <LeftShade />
            <Statement voice="judah" origin="the scribes" text="Guarding their scriptures, letter by letter, for centuries" size={70} width={960} />
          </>
        ),
      },
      {
        at: "now the romans",
        name: "Now — the Romans",
        render: () => (
          <>
            <Photo id="caesarea" grade="dim" from={{ x: 50, y: 50, s: 1.1 }} to={{ x: 50, y: 50, s: 1.15 }} />
            <LeftShade />
            <Statement text="Now — the Romans." size={96} />
          </>
        ),
      },
    ]}
  />
);

export const Ch12Caiaphas: React.FC = () => (
  <ScriptedScene
    id="ch12_caiaphas"
    shots={[
      {
        at: 0,
        name: "Caiaphas in the sources",
        render: (r) => (
          <>
            <Photo id="caiaphas" grade="dim" from={{ x: 40, y: 50, s: 1.2 }} to={{ x: 40, y: 50, s: 1.28 }} />
            <LeftShade />
            <Statement inF={r("the jewish historian josephus")} kicker="Josephus, Jewish historian" text="“Joseph, who was called Caiaphas”" sub="High priest for about eighteen years, under Rome" size={70} width={980} />
          </>
        ),
      },
      {
        at: "november 1990",
        name: "Peace Forest tomb",
        render: (r) => (
          <>
            <Dark />
            <Statement kicker="November 1990 · Peace Forest, Jerusalem" text="A first-century family tomb" sub="Twelve limestone bone boxes — ossuaries" subF={r("with twelve limestone")} size={84} />
          </>
        ),
      },
      {
        at: "one is beautifully decorated",
        name: "The ossuary",
        render: () => (
          <>
            <Photo id="caiaphas" from={{ x: 45, y: 50, s: 1.05 }} to={{ x: 42, y: 55, s: 1.2 }} />
            <ObjectLabel inF={10} title="Ossuary of “Joseph son of Caiaphas”" meta="1st century AD · Israel Museum, Jerusalem" voice="judah" origin="Jerusalem" />
          </>
        ),
      },
      {
        at: "inside were the bones",
        name: "Bones",
        render: () => (
          <>
            <Photo id="caiaphas" from={{ x: 42, y: 55, s: 1.2 }} to={{ x: 40, y: 58, s: 1.3 }} />
            <Chip inF={6} style={{ left: 120, top: 130 }}>Bones of several people — including a man of about sixty</Chip>
          </>
        ),
      },
      {
        at: "joseph caiaphas the same pair",
        name: "The name",
        render: () => (
          <>
            <Photo id="caiaphas" grade="dim" from={{ x: 45, y: 50, s: 1.15 }} to={{ x: 45, y: 50, s: 1.22 }} />
            <LeftShade />
            <GlyphCard inF={6} glyphs="יהוסף בר קיפא" reading="Yehosef bar Qayafa" note="as scratched on the ossuary (Aramaic) · Joseph, son of Caiaphas" style={{ left: 120, top: 220 }} font="hebrew" kicker="Typeset · Jewish square script" />
          </>
        ),
      },
      {
        at: "but not everyone agrees",
        name: "Not everyone agrees",
        render: (r) => (
          <>
            <Photo id="caiaphas" grade="dim" from={{ x: 45, y: 50, s: 1.22 }} to={{ x: 45, y: 50, s: 1.3 }} />
            <LeftShade />
            <NoteList
              kicker="But not everyone agrees"
              items={[
                { inF: r("the inscription doesn't call him"), text: "It never calls him “high priest”", mark: "q" },
                { inF: r("and the spelling"), text: "The spelling of the family name is debated", mark: "q" },
              ]}
            />
          </>
        ),
      },
      {
        at: "whatever you believe",
        name: "A real family",
        render: (r) => (
          <>
            <Photo id="caiaphas" grade="dim" from={{ x: 45, y: 50, s: 1.1 }} to={{ x: 45, y: 50, s: 1.16 }} />
            <LeftShade />
            <Statement text="A real name. A real family." sub="Now the man who gave the final order." subF={r("now the man")} size={84} />
          </>
        ),
      },
    ]}
  />
);

export const Ch13Pilate: React.FC = () => (
  <ScriptedScene
    id="ch13_pilate"
    shots={[
      {
        at: 0,
        name: "Known only from writings",
        render: () => (
          <>
            <Photo id="caesarea" grade="dim" from={{ x: 50, y: 50, s: 1.08 }} to={{ x: 50, y: 50, s: 1.16 }} />
            <LeftShade />
            <Statement inF={140} kicker="For centuries" text="Pontius Pilate: known only from writings" sub="No physical trace" size={72} width={960} />
          </>
        ),
      },
      {
        at: "then in 1961",
        name: "Map · Caesarea",
        render: (r) => (
          <MapView
            highlights={[{ region: "judaea", inF: 0 }]}
            cams={[{ f: 0, lon: 35.6, lat: 32.15, zoom: 11 }, { f: 200, lon: 35.5, lat: 32.2, zoom: 12.5 }]}
            labels={[
              { text: "Caesarea", lon: P2.caesarea[0], lat: P2.caesarea[1], kind: "city", inF: r("at caesarea") },
              { text: "Jerusalem", lon: P2.jerusalem[0], lat: P2.jerusalem[1], kind: "city", inF: 0 },
            ]}
          />
        ),
      },
      {
        at: "turned over a limestone block",
        name: "The theatre",
        render: () => (
          <>
            <Photo id="caesarea" from={{ x: 40, y: 50, s: 1.05 }} to={{ x: 50, y: 50, s: 1.18 }} />
            <ObjectLabel inF={8} title="Roman theatre, Caesarea Maritima" meta="The block had been reused as a step" />
          </>
        ),
      },
      {
        at: "on the underside in latin",
        name: "The Pilate Stone",
        render: () => (
          <>
            <Photo id="pilate" from={{ x: 60, y: 35, s: 1.05 }} to={{ x: 68, y: 32, s: 1.3 }} />
            <ObjectLabel inF={10} title="The Pilate Stone" meta="c. AD 26–36 · Israel Museum, Jerusalem (from Caesarea)" voice="enemy" origin="Rome" />
          </>
        ),
      },
      {
        at: "prefect of judaea his real",
        name: "The Latin",
        render: () => (
          <>
            <Photo id="pilate" grade="dim" from={{ x: 68, y: 32, s: 1.3 }} to={{ x: 68, y: 32, s: 1.38 }} />
            <LeftShade />
            <InscriptionCard
              inF={6}
              kicker="The Latin · typeset · [restored letters]"
              lines={["[…]S TIBERIEVM", "[PON]TIVS PILATVS", "[PRAEF]ECTVS IVDA[EAE]"]}
              note="“Pontius Pilate, Prefect of Judaea” — his real title, carved while in office"
              size={60}
            />
          </>
        ),
      },
      {
        at: "and here's an enemy record",
        name: "Tacitus",
        render: (r) => (
          <>
            <Dark />
            <SourceCard
              inF={r("wrote that christ")}
              voice="enemy"
              origin="Rome"
              text="…suffered the extreme penalty during the reign of Tiberius, at the hands of one of our procurators, Pontius Pilatus."
              source="Tacitus, Annals 15.44 · c. AD 116 · a historian who despised Christians"
              width={1400}
            />
            <Reveal inF={8} outF={r("wrote that christ") - 10} style={{ position: "absolute", left: 120, top: 460 }}>
              <Kicker size={26}>An enemy record that's easy to forget</Kicker>
              <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 84, color: C.ink, marginTop: 10 }}>Tacitus, Roman historian</div>
            </Reveal>
          </>
        ),
      },
      {
        at: "a roman stone",
        name: "Stone + historian",
        render: () => (
          <AbsoluteFill style={{ padding: "150px 120px", flexDirection: "row", gap: 40, background: C.bg }}>
            <Tile id="pilate" inF={0} w={600} h={560} kicker="A Roman stone" caption="The Pilate Stone" focus="70% 35%" />
            <Reveal inF={16} style={{ width: 560, paddingTop: 40 }}>
              <Kicker size={20}>A Roman historian</Kicker>
              <div style={{ marginTop: 18, height: 560, padding: "40px 44px", background: C.panel, borderTop: `3px solid ${C.enemy}`, boxSizing: "border-box" }}>
                <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 56, color: C.ink, lineHeight: 1.15 }}>Tacitus</div>
                <div style={{ fontFamily: F.sans, fontSize: 30, color: C.inkDim, marginTop: 18, lineHeight: 1.35 }}>Annals 15.44 · c. AD 116 · no love for Christians</div>
              </div>
            </Reveal>
          </AbsoluteFill>
        ),
      },
    ]}
  />
);

export const Ch14Yehohanan: React.FC = () => (
  <ScriptedScene
    id="ch14_yehohanan"
    shots={[
      {
        at: 0,
        name: "Rome crucified thousands",
        render: () => (
          <>
            <AbsoluteFill style={{ background: "#070605" }} />
            <Statement inF={150} text="Rome crucified thousands." sub="Josephus: so many crosses around Jerusalem the soldiers ran out of space" size={84} />
          </>
        ),
      },
      {
        at: "and yet for a long time",
        name: "Almost no trace",
        render: (r) => (
          <>
            <AbsoluteFill style={{ background: "#070605" }} />
            <NoteList
              kicker="Why almost no physical trace?"
              items={[
                { inF: r("many victims were never"), text: "Many victims were never properly buried" },
                { inF: r("and iron nails were valuable"), text: "Iron nails were pulled out and reused" },
                { inF: r("ancient jewish writings"), text: "Some were even kept as charms" },
              ]}
            />
          </>
        ),
      },
      {
        at: "then in 1968",
        name: "Map · Giv'at ha-Mivtar",
        render: (r) => (
          <MapView
            highlights={[{ region: "judaea", inF: 0 }]}
            cams={[{ f: 0, lon: 35.6, lat: 31.8, zoom: 12 }, { f: 300, lon: 35.6, lat: 31.8, zoom: 13 }]}
            labels={[
              { text: "Jerusalem · Giv'at ha-Mivtar", lon: 35.235, lat: 31.8, kind: "city", inF: r("giv'at ha mivtar") },
              { text: "Dead Sea", lon: 35.5, lat: 31.45, kind: "water", inF: 0 },
            ]}
          />
        ),
      },
      {
        at: "on the box a name",
        name: "Yehohanan",
        render: () => (
          <>
            <AbsoluteFill style={{ background: "#070605" }} />
            <GlyphCard inF={6} glyphs="יהוחנן" reading="Yehohanan" note="the name on the ossuary · a man in his twenties" style={{ left: 120, top: 260 }} font="hebrew" kicker="Typeset · Jewish square script" />
          </>
        ),
      },
      {
        at: "his right heel bone",
        name: "The heel bone (replica)",
        render: () => (
          <>
            <Photo id="heel" from={{ x: 48, y: 48, s: 1.1 }} to={{ x: 47, y: 47, s: 1.3 }} />
            <ObjectLabel inF={10} title="Heel bone of Yehohanan, with the nail" meta="1st century AD · replica on display, Israel Museum" />
          </>
        ),
      },
      {
        at: "the tip of the nail was bent",
        name: "Diagram",
        render: (r) => <HeelDiagram inF={0} bentF={4} plaqueF={r("there were traces of wood")} />,
      },
      {
        at: "for decades he was the only one",
        name: "Fenstanton",
        render: (r) => (
          <>
            <AbsoluteFill style={{ background: "#070605" }} />
            <Statement inF={r("then in 2017")} kicker="Fenstanton, England · found 2017 · announced 2021" text="Only the second case ever found with the nail still in place" size={70} />
          </>
        ),
      },
      {
        at: "now yehohanan is not jesus",
        name: "Not Jesus — but",
        render: (r) => (
          <>
            <AbsoluteFill style={{ background: "#070605" }} />
            <NoteList
              kicker="Yehohanan is not Jesus — but"
              items={[
                { inF: r("he lived in the same century"), text: "Same century. Same city. Same Roman punishment." },
                { inF: r("his bones show"), text: "Romans in 1st-century Jerusalem nailed victims to the cross", mark: "check" },
                { inF: r("and they show that a crucified man"), text: "A crucified man could still be laid in a family tomb", mark: "check" },
              ]}
            />
          </>
        ),
      },
      {
        at: "luke twenty four",
        name: "Behold my hands",
        render: () => (
          <>
            <Photo id="heel" grade="dim" from={{ x: 48, y: 48, s: 1.3 }} to={{ x: 48, y: 48, s: 1.42 }} />
          </>
        ),
      },
    ]}
  />
);

export const Outro: React.FC = () => (
  <ScriptedScene
    id="outro"
    shots={[
      {
        at: 0,
        name: "Map · Delphi",
        render: (r) => (
          <MapView
            highlights={[{ region: "achaia", inF: r("achaia") }]}
            cams={[{ f: 0, lon: 27.0, lat: 36.5, zoom: 2.6 }, { f: r("the temple of apollo"), lon: 23.6, lat: 38.1, zoom: 7 }]}
            labels={[
              { text: "Delphi", lon: P2.delphi[0], lat: P2.delphi[1], kind: "city", inF: r("at delphi") },
              { text: "Achaia", lon: 22.3, lat: 37.55, kind: "region", inF: r("achaia") },
              { text: "Greece (today)", lon: 22.3, lat: 39.4, kind: "modern", inF: r("in greece") },
            ]}
          />
        ),
      },
      {
        at: "the fragments of a letter",
        name: "Gallio inscription",
        render: () => (
          <>
            <Plate id="gallio" box={{ left: 1100, top: 160, width: 600, height: 640 }} zoom={[1.0, 1.04]} />
            <ObjectLabel inF={10} title="The Gallio inscription" meta="Letter of Claudius · c. AD 52 · Delphi" voice="enemy" origin="Rome" />
          </>
        ),
      },
      {
        at: "acts chapter eighteen",
        name: "Acts 18",
        render: () => <Plate id="gallio" box={{ left: 180, top: 160, width: 600, height: 640 }} zoom={[1.04, 1.08]} />,
      },
      {
        at: "that roman letter",
        name: "A timestamp",
        render: (r) => (
          <MapView
            highlights={[{ region: "achaia", inF: 0 }]}
            cams={[{ f: 0, lon: 23.4, lat: 38.0, zoom: 8 }, { f: 300, lon: 23.4, lat: 38.0, zoom: 9 }]}
            labels={[
              { text: "Delphi", lon: P2.delphi[0], lat: P2.delphi[1], kind: "city", inF: 0 },
              { text: "Corinth · Paul, c. AD 51–52", lon: P2.corinth[0], lat: P2.corinth[1], kind: "city", inF: r("paul's stay in corinth") },
            ]}
          />
        ),
      },
      {
        at: "fourteen objects",
        name: "Recap wall",
        render: () => <RecapWall inF={0} step={9} />,
      },
      {
        at: "archaeology can't prove faith",
        name: "Can't prove faith",
        render: (r) => (
          <>
            <Dark />
            <Statement text="Archaeology can't prove faith." sub="But it can test whether the Bible's world was real." subF={r("but it can test")} size={92} />
          </>
        ),
      },
      {
        at: "and what we left out",
        name: "What we left out",
        render: (r) => (
          <>
            <Dark />
            <NoteList
              kicker="What we left out"
              items={[
                { inF: r("no noah's ark"), text: "“Noah's Ark” rock formation — geologists: natural", mark: "cross" },
                { inF: r("no statue claimed"), text: "A statue claimed to be Joseph — no evidence", mark: "cross" },
                { inF: r("no prophecy maps"), text: "Prophecy maps", mark: "cross" },
                { inF: r("if it couldn't pass the test"), text: "If it couldn't pass the test, it didn't make the video" },
              ]}
            />
          </>
        ),
      },
      {
        at: "as paul wrote",
        name: "Prove all things",
        render: () => <Photo id="louvre311" grade="dim" from={{ x: 50, y: 50, s: 1.2 }} to={{ x: 50, y: 50, s: 1.28 }} />,
      },
      {
        at: "so which object surprised you most",
        name: "End card",
        render: (r) => (
          <EndCard
            askF={4}
            opts={[
              { f: r("the lost hittite empire"), text: "The lost Hittite Empire" },
              { f: r("the cities of the apostle paul"), text: "The cities of the Apostle Paul" },
              { f: r("the printing mistakes"), text: "The “Wicked Bible” printing mistakes" },
            ]}
            thanksF={r("thanks for watching")}
          />
        ),
      },
    ]}
  />
);

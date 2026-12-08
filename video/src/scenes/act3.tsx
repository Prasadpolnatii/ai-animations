/** Act III: Chapters 7–10 (Ketef Hinnom, Babylonian Chronicle & Lachish letter, Jehoiachin, Cyrus). */
import React from "react";
import { AbsoluteFill } from "remotion";
import { C, F } from "../theme";
import { ScriptedScene } from "../components/scene";
import { MapView, P2 } from "../components/MapView";
import { Kicker, Photo, Plate, Reveal } from "../components/primitives";
import { Chip, Compare, GlyphCard, ObjectLabel } from "../components/editorial";
import { CalendarCard, LeftShade, NoteList, Statement, YearsBar } from "../components/cards";
import { VoiceBadge } from "../components/VoiceBadge";

const pt = (p: readonly [number, number]) => [p[0], p[1]] as [number, number];

export const Ch07KetefHinnom: React.FC = () => (
  <ScriptedScene
    id="ch07_ketef_hinnom"
    shots={[
      {
        at: 0,
        name: "Map · Babylon rises",
        render: (r) => (
          <MapView
            highlights={[{ region: "judah", inF: 0 }, { region: "babylonia", inF: r("babylon") }]}
            cams={[{ f: 0, lon: 38.6, lat: 33.2, zoom: 2.6 }, { f: 220, lon: 39.4, lat: 33.0, zoom: 2.9 }]}
            labels={[
              { text: "Jerusalem", lon: P2.jerusalem[0], lat: P2.jerusalem[1], kind: "city", inF: 0 },
              { text: "Babylon", lon: P2.babylon[0], lat: P2.babylon[1], kind: "city", inF: r("babylon") },
              { text: "Babylonia", lon: 45.2, lat: 31.6, kind: "region", inF: r("babylon") },
            ]}
          />
        ),
      },
      {
        at: "before we watch jerusalem fall",
        name: "The oldest piece of the Bible",
        render: (r) => (
          <>
            <Photo id="ketef_hinnom" grade="dim" from={{ x: 30, y: 50, s: 1.15 }} to={{ x: 30, y: 50, s: 1.25 }} />
            <LeftShade strength={0.8} />
            <Statement inF={r("the oldest piece")} text="The oldest piece of the Bible ever found" size={84} width={900} />
          </>
        ),
      },
      {
        at: "1979",
        name: "1979 · Ketef Hinnom",
        render: (r) => (
          <>
            <Photo id="ketef_hinnom" grade="dim" from={{ x: 30, y: 50, s: 1.25 }} to={{ x: 32, y: 50, s: 1.35 }} />
            <LeftShade />
            <Statement kicker="1979 · Gabriel Barkay" text="Burial caves above Jerusalem's Hinnom Valley" sub="A collapsed ceiling sealed one chamber from the robbers" subF={r("part of the ceiling")} size={68} width={980} />
          </>
        ),
      },
      {
        at: "among the pottery",
        name: "Two silver scrolls",
        render: (r) => (
          <>
            <Photo id="ketef_hinnom" from={{ x: 28, y: 50, s: 1.05 }} to={{ x: 28, y: 48, s: 1.3 }} />
            <ObjectLabel inF={10} title="Ketef Hinnom silver scrolls" meta="c. 600 BC · Israel Museum, Jerusalem" voice="judah" origin="Jerusalem" />
            <Chip inF={r("took about three years")} style={{ left: 120, top: 130 }}>Unrolling them took about three years</Chip>
          </>
        ),
      },
      {
        at: "and when they were finally opened",
        name: "Opened",
        render: () => <Photo id="ketef_hinnom" from={{ x: 25, y: 45, s: 1.4 }} to={{ x: 25, y: 40, s: 1.6 }} />,
      },
      {
        at: "the priestly blessing",
        name: "In Paleo-Hebrew",
        render: () => (
          <>
            <Photo id="ketef_hinnom" grade="dim" from={{ x: 30, y: 45, s: 1.3 }} to={{ x: 30, y: 45, s: 1.4 }} />
            <LeftShade />
            <GlyphCard inF={6} glyphs="𐤉𐤁𐤓𐤊𐤊 𐤉𐤄𐤅𐤄 𐤅𐤉𐤔𐤌𐤓𐤊" reading="“May YHWH bless you and keep you”" note="Ketef Hinnom · the Priestly Blessing (Numbers 6)" style={{ left: 120, top: 220 }} />
          </>
        ),
      },
      {
        at: "these silver scrolls date",
        name: "Older than the Dead Sea Scrolls",
        render: (r) => (
          <>
            <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #1b1814, ${C.bg} 70%)` }} />
            <YearsBar
              title="Written before the fire"
              a={{ year: "c. 600 BC", label: "Ketef Hinnom silver scrolls — before Babylon destroyed Jerusalem", inF: 8 }}
              b={{ year: "c. 250 BC +", label: "The oldest Dead Sea Scrolls", inF: r("centuries older") }}
              gap={{ text: "centuries older", inF: r("centuries older") + 10 }}
            />
            <NoteList items={[{ inF: r("a new imaging study"), text: "2004: a new imaging study backs the early date", mark: "check" }]} top={760} />
          </>
        ),
      },
      {
        at: "not an enemy record",
        name: "A blessing around the neck",
        render: () => (
          <>
            <Photo id="ketef_hinnom" grade="dim" from={{ x: 28, y: 50, s: 1.1 }} to={{ x: 28, y: 50, s: 1.2 }} />
            <LeftShade />
            <Statement voice="judah" origin="Jerusalem" text="Someone in Jerusalem, wearing a blessing around their neck" size={70} width={960} />
          </>
        ),
      },
    ]}
  />
);

const JUDAH_FORTS = (inF = 0) => [
  { text: "Jerusalem", lon: P2.jerusalem[0], lat: P2.jerusalem[1], kind: "city" as const, inF },
  { text: "Lachish", lon: P2.lachish[0], lat: P2.lachish[1], kind: "city" as const, inF, dy: 40 },
  { text: "Azekah", lon: P2.azekah[0], lat: P2.azekah[1], kind: "city" as const, inF },
];

export const Ch08Chronicle: React.FC = () => (
  <ScriptedScene
    id="ch08_babylon_chronicle"
    shots={[
      {
        at: 0,
        name: "The Chronicle",
        render: (r) => (
          <>
            <Plate id="bab_chronicle" box={{ left: 1260, top: 80, width: 560, height: 920 }} zoom={[1.0, 1.06]} />
            <ObjectLabel inF={r("one of them now in the british museum")} title="Babylonian Chronicle" meta="ABC 5 · Nebuchadnezzar's early reign · British Museum" voice="enemy" origin="Babylon" />
          </>
        ),
      },
      {
        at: "now read second kings chapter twenty four",
        name: "A king of his own choice",
        render: (r) => (
          <>
            <Photo id="bab_chronicle" grade="dim" from={{ x: 50, y: 50, s: 1.2 }} to={{ x: 50, y: 55, s: 1.3 }} />
            <LeftShade />
            <Statement inF={r("zedekiah a king")} kicker="“A king of his own choice”" text="Zedekiah" sub="Put on the throne by Nebuchadnezzar — in both records" size={110} width={900} />
          </>
        ),
      },
      {
        at: "the second day of adar",
        name: "Calendar",
        render: (r) => (
          <>
            <AbsoluteFill style={{ background: `radial-gradient(ellipse at 40% 50%, #1b1814, ${C.bg} 70%)` }} />
            <CalendarCard inF={4} convF={r("works out to mid march")} />
          </>
        ),
      },
      {
        at: "one honest footnote",
        name: "7th or 8th year",
        render: (r) => (
          <Compare
            kicker="One honest footnote"
            title="Seventh year, or eighth?"
            left={{ inF: r("while the tablet says seventh"), badge: <VoiceBadge voice="enemy" origin="Babylonian Chronicle" size={20} />, text: "Nebuchadnezzar's 7th year" }}
            right={{ inF: r("the bible counts this"), badge: <Kicker size={22}>The Bible · 2 Kings 24:12</Kicker>, text: "Nebuchadnezzar's 8th year" }}
            footer={{ inF: r("that's not a contradiction"), text: "Not a contradiction: they counted a king's years differently." }}
          />
        ),
      },
      {
        at: "ten years later",
        name: "Map · the last war",
        render: () => (
          <MapView
            highlights={[{ region: "judah", inF: 0 }]}
            cams={[{ f: 0, lon: 35.6, lat: 31.65, zoom: 13 }, { f: 160, lon: 35.6, lat: 31.65, zoom: 14 }]}
            labels={JUDAH_FORTS(0)}
            glows={[
              { lon: P2.jerusalem[0], lat: P2.jerusalem[1], r: 9, color: "#ff8a3c", inF: 10 },
              { lon: P2.lachish[0], lat: P2.lachish[1], r: 9, color: "#ff8a3c", inF: 10 },
              { lon: P2.azekah[0], lat: P2.azekah[1], r: 9, color: "#ff8a3c", inF: 10 },
            ]}
          />
        ),
      },
      {
        at: "in 1935",
        name: "Lachish letters",
        render: (r) => (
          <>
            <Plate id="lachish_letter3" box={{ left: 1080, top: 70, width: 640, height: 940 }} zoom={[1.0, 1.05]} />
            <ObjectLabel inF={r("found letters written in ink")} title="The Lachish Letters" meta="Ink on pottery · c. 588 BC · (photo: Letter 3)" voice="judah" origin="Lachish" />
          </>
        ),
      },
      {
        at: "we cannot see azekah",
        nth: 1,
        name: "Signal fires",
        render: (r) => (
          <MapView
            highlights={[{ region: "judah", inF: 0 }]}
            cams={[{ f: 0, lon: 35.75, lat: 31.68, zoom: 15 }, { f: 400, lon: 35.75, lat: 31.68, zoom: 16 }]}
            labels={JUDAH_FORTS(0)}
            glows={[
              { lon: P2.lachish[0], lat: P2.lachish[1], r: 9, color: "#ff8a3c", inF: 0 },
              { lon: P2.azekah[0], lat: P2.azekah[1], r: 9, color: "#ff8a3c", inF: 0, outF: 10 },
              { lon: P2.jerusalem[0], lat: P2.jerusalem[1], r: 9, color: "#ff8a3c", inF: 0 },
            ]}
            caption="Map: Natural Earth (public domain) · fire signals are illustrative"
          />
        ),
      },
      {
        at: "the last two fortress cities",
        name: "Named together",
        render: () => (
          <>
            <Photo id="lachish_letter3" grade="dim" from={{ x: 50, y: 45, s: 1.2 }} to={{ x: 50, y: 45, s: 1.3 }} />
            <LeftShade />
            <Statement kicker="Lachish & Azekah" text="Named together by the prophet — and by a soldier in the trenches" size={66} width={980} />
          </>
        ),
      },
      {
        at: "many scholars read the letter",
        name: "Two readings",
        render: (r) => (
          <>
            <Photo id="lachish_letter3" grade="dim" from={{ x: 50, y: 45, s: 1.3 }} to={{ x: 50, y: 45, s: 1.38 }} />
            <LeftShade />
            <NoteList
              items={[
                { inF: 4, text: "Many: Azekah's signal fire had gone dark", mark: "q" },
                { inF: r("others are more careful"), text: "Others: he simply couldn't see it from his post", mark: "q" },
                { inF: r("either way the match"), text: "Either way, the match with Jeremiah is real", mark: "check" },
              ]}
              top={330}
            />
          </>
        ),
      },
      {
        at: "not long after",
        name: "The Temple burned",
        render: () => (
          <>
            <Photo id="ishtar" grade="dim" from={{ x: 50, y: 50, s: 1.1 }} to={{ x: 50, y: 50, s: 1.2 }} />
            <LeftShade strength={0.8} />
            <Statement text="Jerusalem fell. The Temple burned." size={84} />
          </>
        ),
      },
    ]}
  />
);

export const Ch09Jehoiachin: React.FC = () => (
  <ScriptedScene
    id="ch09_jehoiachin"
    shots={[
      {
        at: 0,
        name: "Jehoiachin · route to Babylon",
        render: () => (
          <MapView
            highlights={[{ region: "judah", inF: 0 }, { region: "babylonia", inF: 30 }]}
            cams={[{ f: 0, lon: 39.3, lat: 33.6, zoom: 2.6 }, { f: 400, lon: 40.0, lat: 33.6, zoom: 2.9 }]}
            labels={[
              { text: "Jerusalem", lon: P2.jerusalem[0], lat: P2.jerusalem[1], kind: "city", inF: 0 },
              { text: "Babylon", lon: P2.babylon[0], lat: P2.babylon[1], kind: "city", inF: 30 },
            ]}
            routes={[{ pts: [pt(P2.jerusalem), [36.3, 33.6], [38.0, 35.8], [40.8, 34.6], [43.5, 33.3], pt(P2.babylon)], inF: 20, dur: 110, color: C.enemy }]}
          />
        ),
      },
      {
        at: "it's an oddly specific way",
        name: "The receipts",
        render: (r) => (
          <>
            <Photo id="ishtar" grade="dim" from={{ x: 50, y: 45, s: 1.15 }} to={{ x: 50, y: 45, s: 1.25 }} />
            <LeftShade />
            <Statement inF={r("and about twenty five centuries")} text="Twenty-five centuries later… the receipts." size={84} />
          </>
        ),
      },
      {
        at: "in the early 1900s",
        name: "Ishtar Gate",
        render: (r) => (
          <>
            <Photo id="ishtar" from={{ x: 50, y: 55, s: 1.05 }} to={{ x: 50, y: 45, s: 1.2 }} />
            <ObjectLabel inF={10} title="Ishtar Gate (reconstructed)" meta="Babylon · Pergamon Museum, Berlin" />
            <Chip inF={r("they were ration lists")} style={{ left: 120, top: 130 }}>Ration lists from a vaulted building near the gate</Chip>
          </>
        ),
      },
      {
        at: "one name stood out",
        name: "The tablet",
        render: () => (
          <>
            <Plate id="jehoiachin" box={{ left: 760, top: 110, width: 1040, height: 760 }} zoom={[1.0, 1.06]} />
            <ObjectLabel inF={6} title="Jehoiachin's ration tablet" meta="c. 592 BC · Vorderasiatisches Museum, Berlin" voice="enemy" origin="Babylon" />
          </>
        ),
      },
      {
        at: "ya'u kinu jehoiachin",
        name: "Ya'u-kinu = Jehoiachin",
        render: () => (
          <>
            <Photo id="jehoiachin" grade="dim" from={{ x: 62, y: 55, s: 1.3 }} to={{ x: 62, y: 55, s: 1.4 }} />
            <LeftShade />
            <Statement kicker="In the Babylonian tablet" text="Ya'u-kinu = Jehoiachin" sub="“King of the land of Yahudu” — still called king, as a prisoner" size={96} />
          </>
        ),
      },
      {
        at: "one of these tablets is dated",
        name: "Honestly",
        render: (r) => (
          <>
            <Photo id="jehoiachin" grade="dim" from={{ x: 60, y: 55, s: 1.2 }} to={{ x: 60, y: 55, s: 1.28 }} />
            <LeftShade />
            <NoteList
              kicker="Honestly"
              items={[
                { inF: r("so honestly"), text: "c. 592 BC — years before the release in 2 Kings 25", mark: "q" },
                { inF: r("they show the earlier arrangement"), text: "The earlier arrangement, not the seat at the king's table" },
                { inF: r("but they show exactly"), text: "A captive king, alive in Babylon, with his sons", mark: "check" },
              ]}
            />
          </>
        ),
      },
      {
        at: "a king of judah's grocery",
        name: "Grocery receipts",
        render: (r) => (
          <>
            <Plate id="jehoiachin" box={{ left: 760, top: 110, width: 1040, height: 760 }} zoom={[1.04, 1.1]} />
            <Chip inF={r("the tablets are in berlin's")} style={{ left: 120, top: 130 }}>Berlin · reopening in stages from 2027</Chip>
          </>
        ),
      },
    ]}
  />
);

export const Ch10Cyrus: React.FC = () => (
  <ScriptedScene
    id="ch10_cyrus"
    shots={[
      {
        at: 0,
        name: "Map · Persia",
        render: (r) => (
          <MapView
            highlights={[{ region: "babylonia", inF: 0 }, { region: "persia", inF: r("cyrus the great") }]}
            cams={[{ f: 0, lon: 46.5, lat: 32.2, zoom: 2.4 }, { f: 170, lon: 47.0, lat: 32.2, zoom: 2.7 }]}
            labels={[
              { text: "Babylon", lon: P2.babylon[0], lat: P2.babylon[1], kind: "city", inF: 0 },
              { text: "Persia", lon: 53.2, lat: 30.3, kind: "region", inF: r("cyrus the great") },
              { text: "Jerusalem", lon: P2.jerusalem[0], lat: P2.jerusalem[1], kind: "city", inF: 0 },
            ]}
          />
        ),
      },
      {
        at: "in 1879",
        name: "The cylinder",
        render: (r) => (
          <>
            <Plate id="cyrus" box={{ left: 640, top: 130, width: 1180, height: 620 }} zoom={[1.0, 1.06]} />
            <ObjectLabel inF={r("it's known today")} title="Cyrus Cylinder" meta="after 539 BC · from Babylon · British Museum" voice="enemy" origin="Persia" />
          </>
        ),
      },
      {
        at: "now read the opening",
        name: "Ezra & Isaiah",
        render: () => <Photo id="cyrus" grade="dim" from={{ x: 25, y: 50, s: 1.2 }} to={{ x: 30, y: 50, s: 1.3 }} />,
      },
      {
        at: "now the honesty check",
        name: "Honesty check",
        render: (r) => (
          <>
            <Photo id="cyrus" grade="dim" from={{ x: 60, y: 50, s: 1.2 }} to={{ x: 60, y: 50, s: 1.28 }} />
            <LeftShade />
            <NoteList
              kicker="The honesty check"
              title="What the cylinder does not say"
              items={[
                { inF: r("does not mention the jews"), text: "No Jews. No Judah. No Jerusalem.", mark: "cross" },
                { inF: r("the places it names"), text: "The places it names are in Mesopotamia" },
                { inF: r("some videos claim"), text: "“Proves Ezra 1”? It doesn't.", mark: "cross" },
              ]}
            />
          </>
        ),
      },
      {
        at: "what it shows is the policy",
        name: "Map · going home",
        render: () => (
          <MapView
            highlights={[{ region: "babylonia", inF: 0 }, { region: "judah", inF: 60 }]}
            cams={[{ f: 0, lon: 40.2, lat: 33.4, zoom: 2.8 }, { f: 300, lon: 40.0, lat: 33.4, zoom: 3.0 }]}
            labels={[
              { text: "Babylon", lon: P2.babylon[0], lat: P2.babylon[1], kind: "city", inF: 0 },
              { text: "Jerusalem", lon: P2.jerusalem[0], lat: P2.jerusalem[1], kind: "city", inF: 0 },
            ]}
            routes={[{ pts: [pt(P2.babylon), [43.5, 33.3], [40.8, 34.6], [38.0, 35.8], [36.3, 33.6], pt(P2.jerusalem)], inF: 10, dur: 120, color: C.judah }]}
          />
        ),
      },
      {
        at: "the exiles went home",
        name: "Persia → Greece → Rome",
        render: (r) => (
          <>
            <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, #1b1814, ${C.bg} 70%)` }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 430, display: "flex", justifyContent: "center", gap: 56 }}>
              {[
                { t: "Persia", f: r("persia gave way") },
                { t: "→", f: r("to greece") - 6 },
                { t: "Greece", f: r("to greece") },
                { t: "→", f: r("to rome") - 6 },
                { t: "Rome", f: r("to rome") },
              ].map((w, i) => (
                <Reveal key={i} inF={w.f}>
                  <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 104, color: w.t === "→" ? C.brass : C.ink }}>{w.t}</div>
                </Reveal>
              ))}
            </div>
            <Reveal inF={r("one more voice from judah")} style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center" }}>
              <div style={{ fontFamily: F.serifItalic, fontStyle: "italic", fontSize: 50, color: C.judah }}>…one more voice from Judah, hidden in a cave</div>
            </Reveal>
          </>
        ),
      },
    ]}
  />
);

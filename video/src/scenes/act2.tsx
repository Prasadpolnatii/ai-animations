/** Act II: Chapter 4 (Hezekiah), Chapter 5 (Lachish reliefs), Chapter 6 (Sennacherib's prism). */
import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "../theme";
import { ScriptedScene } from "../components/scene";
import { MapView, P2 } from "../components/MapView";
import { Photo, Plate } from "../components/primitives";
import { Chip, ObjectLabel, Tile } from "../components/editorial";
import { LeftShade, NoteList, SealIllustration, Statement, TributeCompare, TunnelDiagram } from "../components/cards";

const JUDAH_LABELS = (inF = 0) => [
  { text: "Jerusalem", lon: P2.jerusalem[0], lat: P2.jerusalem[1], kind: "city" as const, inF },
  { text: "Judah", lon: 35.05, lat: 31.45, kind: "region" as const, inF },
  { text: "Dead Sea", lon: 35.49, lat: 31.45, kind: "water" as const, inF },
];

export const Ch04Hezekiah: React.FC = () => (
  <ScriptedScene
    id="ch04_hezekiah"
    shots={[
      {
        at: 0,
        name: "Map · Assyria returns",
        render: (r) => (
          <MapView
            highlights={[{ region: "assyria", inF: 0, outF: r("this time for jerusalem") }, { region: "judah", inF: r("this time for jerusalem") }]}
            cams={[
              { f: 0, lon: 40.5, lat: 34.2, zoom: 2.3 },
              { f: r("this time for jerusalem") + 20, lon: 35.9, lat: 31.7, zoom: 9 },
            ]}
            labels={[
              { text: "Assyria", lon: 43.2, lat: 36.9, kind: "region", inF: 0, outF: r("this time for jerusalem") },
              { text: "Nineveh", lon: P2.nineveh[0], lat: P2.nineveh[1], kind: "city", inF: 0, outF: r("this time for jerusalem") },
              ...JUDAH_LABELS(r("this time for jerusalem")),
            ]}
            routes={[{ pts: [P2.nineveh as unknown as [number, number], [38.5, 36.4], [36.5, 34.2], [35.24, 31.8]], inF: 10, dur: 90, color: C.enemy }]}
          />
        ),
      },
      {
        at: "hezekiah king of judah knew",
        name: "Gihon Spring",
        render: (r) => (
          <>
            <Photo id="gihon" from={{ x: 45, y: 50, s: 1.05 }} to={{ x: 50, y: 60, s: 1.2 }} />
            <Chip inF={r("the gihon spring")} style={{ left: 120, top: 130 }}>Gihon Spring — outside the strongest walls</Chip>
          </>
        ),
      },
      {
        at: "so hezekiah did something incredible",
        name: "Tunnel diagram",
        render: (r) => <TunnelDiagram drawF={r("he stopped")} drawDur={r("he cut a tunnel") - r("he stopped") + 30} lengthF={r("533 metres")} />,
      },
      {
        at: "you can walk through it today",
        name: "Inside the tunnel",
        render: () => (
          <>
            <Photo id="tunnel" from={{ x: 50, y: 50, s: 1.05 }} to={{ x: 50, y: 60, s: 1.22 }} />
            <ObjectLabel inF={10} title="Hezekiah's Tunnel" meta="City of David, Jerusalem · c. 700 BC" voice="judah" origin="Jerusalem" />
          </>
        ),
      },
      {
        at: "in 1880",
        name: "Siloam Inscription",
        render: (r) => (
          <>
            <Plate id="siloam_inscr" box={{ left: 560, top: 120, width: 1240, height: 600 }} zoom={[1.0, 1.06]} />
            <ObjectLabel inF={r("noticed letters carved")} title="Siloam Inscription" meta="Paleo-Hebrew · c. 700 BC · original in Istanbul" voice="judah" origin="Jerusalem" />
          </>
        ),
      },
      {
        at: "this isn't an enemy record",
        name: "Judah's own voice",
        render: () => (
          <>
            <Photo id="tunnel" grade="dim" from={{ x: 50, y: 50, s: 1.2 }} to={{ x: 50, y: 50, s: 1.3 }} />
            <LeftShade />
            <Statement voice="judah" origin="the workmen" text="Not an enemy record — the pride of the men who dug it" size={72} />
          </>
        ),
      },
      {
        at: "to be fair",
        name: "To be fair",
        render: (r) => (
          <>
            <Photo id="tunnel" grade="dim" from={{ x: 50, y: 55, s: 1.3 }} to={{ x: 50, y: 55, s: 1.4 }} />
            <LeftShade />
            <NoteList
              kicker="To be fair"
              items={[
                { inF: r("the inscription never names"), text: "The inscription never names Hezekiah", mark: "q" },
                { inF: r("but radiocarbon dating"), text: "Radiocarbon: c. 700 BC — right in Hezekiah's reign", mark: "check" },
              ]}
            />
          </>
        ),
      },
      {
        at: "and in 2015",
        name: "Hezekiah's seal (illustration)",
        render: (r) => <SealIllustration inF={r("hezekiah himself turned up")} readF={r("it reads")} />,
      },
      {
        at: "the king's own seal",
        name: "A real bulla from his court",
        render: () => (
          <>
            <Photo id="bulla_yehozarah" from={{ x: 50, y: 48, s: 1.1 }} to={{ x: 52, y: 48, s: 1.25 }} />
            <ObjectLabel inF={10} title="Seal of Yehozarah, servant of Hezekiah" meta="A real bulla from Hezekiah's court · 8th century BC" voice="judah" origin="Jerusalem" />
          </>
        ),
      },
      {
        at: "evidence meter the seal",
        name: "Two verdicts",
        render: () => <Photo id="tunnel" grade="dim" from={{ x: 45, y: 50, s: 1.1 }} to={{ x: 45, y: 50, s: 1.18 }} />,
      },
      {
        at: "hezekiah was ready",
        name: "Map · toward Lachish",
        render: () => (
          <MapView
            highlights={[{ region: "judah", inF: 0 }]}
            cams={[{ f: 0, lon: 35.6, lat: 31.65, zoom: 9 }, { f: 120, lon: 35.5, lat: 31.6, zoom: 11 }]}
            labels={[...JUDAH_LABELS(0), { text: "Lachish", lon: P2.lachish[0], lat: P2.lachish[1], kind: "city", inF: 20 }]}
          />
        ),
      },
    ]}
  />
);

export const Ch05Lachish: React.FC = () => (
  <ScriptedScene
    id="ch05_lachish_reliefs"
    shots={[
      {
        at: 0,
        name: "Map · Lachish",
        render: (r) => (
          <MapView
            highlights={[{ region: "judah", inF: 0 }]}
            cams={[{ f: 0, lon: 35.75, lat: 31.6, zoom: 11 }, { f: 300, lon: 35.7, lat: 31.6, zoom: 12 }]}
            labels={[...JUDAH_LABELS(0), { text: "Lachish", lon: P2.lachish[0], lat: P2.lachish[1], kind: "city", inF: r("lachish") }]}
            glows={[{ lon: P2.lachish[0], lat: P2.lachish[1], r: 10, color: C.enemy, inF: r("lachish") }]}
          />
        ),
      },
      {
        at: "in the 1840s",
        name: "Map · Nineveh",
        render: (r) => (
          <MapView
            highlights={[{ region: "judah", inF: 0, outF: r("at nineveh") }, { region: "assyria", inF: r("at nineveh") }]}
            cams={[{ f: 0, lon: 38.8, lat: 33.8, zoom: 2.4 }, { f: r("at nineveh") + 10, lon: 42.6, lat: 35.9, zoom: 5 }]}
            labels={[
              { text: "Lachish", lon: P2.lachish[0], lat: P2.lachish[1], kind: "city", inF: 0 },
              { text: "Nineveh", lon: P2.nineveh[0], lat: P2.nineveh[1], kind: "city", inF: r("at nineveh") },
              { text: "Iraq (today)", lon: 43.8, lat: 34.6, kind: "modern", inF: r("at nineveh") },
            ]}
          />
        ),
      },
      {
        at: "and he found one room",
        name: "The relief wall",
        render: (r) => (
          <>
            <Photo id="lachish_relief_a" from={{ x: 5, y: 50, s: 1.35 }} to={{ x: 95, y: 50, s: 1.35 }} />
            <ObjectLabel inF={r("not babylon")} title="The Lachish Reliefs" meta="Sennacherib's palace, Nineveh · c. 700 BC · British Museum" voice="enemy" origin="Assyria" />
          </>
        ),
      },
      {
        at: "it plays like a movie in stone",
        name: "Movie in stone",
        render: () => <Photo id="lachish_relief_a" from={{ x: 25, y: 60, s: 1.8 }} to={{ x: 70, y: 55, s: 1.9 }} />,
      },
      {
        at: "then the city falls",
        name: "Prisoners (palace relief)",
        render: () => <Photo id="lachish_relief_b" from={{ x: 40, y: 50, s: 1.08 }} to={{ x: 60, y: 55, s: 1.25 }} />,
      },
      {
        at: "and at the end the emperor",
        name: "The emperor's caption",
        render: () => <Photo id="lachish_relief_a" from={{ x: 85, y: 50, s: 1.6 }} to={{ x: 92, y: 45, s: 1.75 }} />,
      },
      {
        at: "here's what makes this chilling",
        name: "The ramp at Lachish",
        render: (r) => (
          <>
            <Photo id="lachish_ramp" from={{ x: 45, y: 45, s: 1.05 }} to={{ x: 40, y: 45, s: 1.2 }} />
            <ObjectLabel inF={r("the assyrian siege ramp")} title="Tel Lachish" meta="The Assyrian siege ramp, still in place" />
          </>
        ),
      },
      {
        at: "the carving in nineveh",
        name: "Same story",
        render: () => (
          <AbsoluteFill style={{ padding: "160px 120px", flexDirection: "row", gap: 40, background: C.bg }}>
            <Tile id="lachish_relief_a" inF={0} w={450} h={480} kicker="Carved at Nineveh" caption="The Lachish Reliefs" focus="35% 50%" />
            <Tile id="lachish_ramp" inF={14} w={450} h={480} kicker="In the ground at Lachish" caption="The siege ramp" />
          </AbsoluteFill>
        ),
      },
      {
        at: "lachish fell",
        name: "Jerusalem next",
        render: (r) => (
          <MapView
            highlights={[{ region: "judah", inF: 0 }]}
            cams={[{ f: 0, lon: 35.6, lat: 31.65, zoom: 11 }, { f: 200, lon: 35.6, lat: 31.7, zoom: 12.5 }]}
            labels={[...JUDAH_LABELS(0), { text: "Lachish — fallen", lon: P2.lachish[0], lat: P2.lachish[1], kind: "city", inF: 0 }]}
            glows={[
              { lon: P2.lachish[0], lat: P2.lachish[1], r: 10, color: C.enemy, inF: 0 },
              { lon: P2.jerusalem[0], lat: P2.jerusalem[1], r: 12, color: C.brass, inF: r("jerusalem was next") },
            ]}
          />
        ),
      },
    ]}
  />
);

export const Ch06Prism: React.FC = () => (
  <ScriptedScene
    id="ch06_sennacherib_prism"
    shots={[
      {
        at: 0,
        name: "The prism",
        render: (r) => (
          <>
            <Plate id="taylor_prism" box={{ left: 1260, top: 70, width: 560, height: 940 }} zoom={[1.0, 1.06]} />
            <ObjectLabel inF={r("copies survive")} title="Sennacherib's Prism" meta="Taylor Prism · written c. 691 BC · British Museum" voice="enemy" origin="Assyria" />
            <Chip inF={r("london chicago")} style={{ left: 120, top: 130 }}>Copies: London · Chicago · Jerusalem</Chip>
          </>
        ),
      },
      {
        at: "so listen carefully",
        name: "Prism close",
        render: () => <Photo id="taylor_prism" from={{ x: 50, y: 62, s: 1.15 }} to={{ x: 50, y: 70, s: 1.35 }} />,
      },
      {
        at: "like a bird in a cage it sounds",
        name: "What's missing",
        render: () => (
          <>
            <Photo id="taylor_prism" grade="dim" from={{ x: 50, y: 60, s: 1.3 }} to={{ x: 50, y: 60, s: 1.38 }} />
            <LeftShade />
            <Statement kicker="But notice what's missing" text="“Like a bird in a cage”" size={108} italic />
          </>
        ),
      },
      {
        at: "forty six cities besieged",
        name: "Never captured",
        render: (r) => (
          <>
            <Photo id="taylor_prism" grade="dim" from={{ x: 50, y: 60, s: 1.38 }} to={{ x: 50, y: 60, s: 1.45 }} />
            <LeftShade />
            <NoteList
              items={[
                { inF: 4, text: "46 walled cities — besieged and conquered", mark: "check" },
                { inF: r("lachish a whole"), text: "Lachish — a whole palace room of celebration", mark: "check" },
                { inF: r("jerusalem caged"), text: "Jerusalem — caged, surrounded… never “captured”", mark: "cross" },
              ]}
              top={330}
            />
          </>
        ),
      },
      {
        at: "the bible says why",
        name: "Map · Jerusalem stands",
        render: () => (
          <MapView
            highlights={[{ region: "judah", inF: 0 }]}
            cams={[{ f: 0, lon: 35.95, lat: 31.7, zoom: 10 }, { f: 300, lon: 35.95, lat: 31.7, zoom: 11 }]}
            labels={[...JUDAH_LABELS(0), { text: "Lachish", lon: P2.lachish[0], lat: P2.lachish[1], kind: "city", inF: 0 }]}
            glows={[{ lon: P2.jerusalem[0], lat: P2.jerusalem[1], r: 14, color: C.brass, inF: 0 }]}
          />
        ),
      },
      {
        at: "the prism mentions no disaster",
        name: "Still standing",
        render: (r) => (
          <>
            <Photo id="taylor_prism" grade="dim" from={{ x: 50, y: 30, s: 1.2 }} to={{ x: 50, y: 30, s: 1.3 }} />
            <LeftShade />
            <Statement inF={r("but the enemy's own account")} text="The enemy's own account ends with Jerusalem still standing." size={70} />
          </>
        ),
      },
      {
        at: "now here's an honest detail",
        name: "Tribute numbers",
        render: (r) => (
          <>
            <AbsoluteFill style={{ background: `radial-gradient(ellipse at 30% 40%, #1b1814, ${C.bg} 70%)` }} />
            <TributeCompare
              heads={["Sennacherib's Prism", "2 Kings 18:14"]}
              rows={[
                { label: "Gold", a: "30 talents", b: "30 talents", match: true, inA: r("thirty talents of gold"), inB: r("thirty talents of gold", { nth: 1 }), inV: r("the gold matches exactly") },
                { label: "Silver", a: "800 talents", b: "300 talents", match: false, inA: r("eight hundred talents"), inB: r("three hundred talents"), inV: r("the silver doesn't") },
              ]}
            />
            <NoteList items={[{ inF: r("scholars suggest"), text: "Different weights? Other payments? Bragging? You decide.", mark: "q" }]} top={800} width={960} />
          </>
        ),
      },
      {
        at: "and one last match",
        name: "Killed by his sons",
        render: (r) => (
          <>
            <Photo id="taylor_prism" grade="dim" from={{ x: 50, y: 50, s: 1.1 }} to={{ x: 50, y: 50, s: 1.18 }} />
            <LeftShade />
            <NoteList
              kicker="One last match"
              items={[
                { inF: r("killed by his own sons"), text: "2 Kings: killed by his own sons" },
                { inF: r("esarhaddon became king"), text: "…and Esarhaddon became king" },
                { inF: r("assyrian and babylonian records"), text: "Confirmed by Assyrian & Babylonian records", mark: "check" },
              ]}
            />
          </>
        ),
      },
    ]}
  />
);

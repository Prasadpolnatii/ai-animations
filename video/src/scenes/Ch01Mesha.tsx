import React from "react";
import { AbsoluteFill } from "remotion";
import { chapter } from "../data";
import { fAt } from "../lib/cues";
import { C } from "../theme";
import { MapView, PLACES } from "../components/MapView";
import { Kicker, Photo, Plate, Shot } from "../components/primitives";
import { Checklist, Chip, Compare, GlyphCard, ObjectLabel } from "../components/editorial";
import { VoiceBadge } from "../components/VoiceBadge";

const ID = "ch01_mesha";

export const Ch01Mesha: React.FC = () => {
  const ch = chapter(ID);
  const f = (p: string, o?: { nth?: number; edge?: "start" | "end" }) => fAt(ch.frame, ID, p, o);
  const end = ch.end.frame - ch.frame;

  const tKingdom = f("a kingdom on the eastern side");
  const tLook = f("look closely");
  const tBrown = f("the rough brown pieces");
  const tBlack = f("the smooth black stone");
  const tVerse = f("and mesha is no stranger");
  const tRebel = f("then the bible says");
  const tOmri = f("omri the king");
  const tMore = f("and there's more");
  const tHonest = f("now the honest part");
  const tBig = f("but on the big picture");

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <Shot name="Stele + chapter card" from={0} to={tKingdom} fadeIn={20}>
        <Plate id="mesha_full" box={{ left: 1080, top: 90, width: 640, height: 900 }} zoom={[1.0, 1.05]} />
      </Shot>

      <Shot name="Map · Moab" from={tKingdom} to={tLook}>
        <MapView
          cams={[
            { f: 0, lon: 35.9, lat: 31.75, zoom: 6 },
            { f: f("one of israel's oldest rivals") - tKingdom + 10, lon: 35.75, lat: 31.75, zoom: 10.5 },
          ]}
          labels={[
            { text: "Dead Sea", lon: PLACES.deadSea[0], lat: PLACES.deadSea[1], kind: "water", inF: 0 },
            { text: "Moab", lon: PLACES.moab[0], lat: PLACES.moab[1], kind: "region", inF: 8 },
            { text: "Dhiban", lon: PLACES.dhiban[0], lat: PLACES.dhiban[1], kind: "city", inF: 20 },
            { text: "Israel", lon: PLACES.israel[0], lat: PLACES.israel[1], kind: "region", inF: f("one of israel's oldest rivals") - tKingdom },
            { text: "Jordan (today)", lon: 36.55, lat: 31.0, kind: "modern", inF: 30 },
          ]}
          glows={[
            { lon: PLACES.moab[0], lat: PLACES.moab[1] + 0.1, r: 26, color: C.enemy, inF: 8 },
            { lon: PLACES.israel[0], lat: PLACES.israel[1], r: 26, color: C.brass, inF: f("one of israel's oldest rivals") - tKingdom },
          ]}
          callouts={[{ id: "mesha_detail", lon: PLACES.dhiban[0], lat: PLACES.dhiban[1], x: 1500, y: 330, title: "Mesha Stele", sub: "Found at Dhiban · 1868", inF: 40 }]}
        />
      </Shot>

      <Shot name="In the Louvre today" from={tLook} to={tBrown}>
        <Plate id="mesha_full" box={{ left: 640, top: 80, width: 640, height: 920 }} zoom={[1.0, 1.08]} />
        <ObjectLabel inF={6} title="Mesha Stele" meta="c. 840 BC · Louvre, Paris · AO 5066" voice="enemy" origin="Moab" />
      </Shot>

      <Shot name="Original fragments" from={tBrown} to={tBlack}>
        <Photo id="mesha_detail" from={{ x: 45, y: 45, s: 1.05 }} to={{ x: 80, y: 80, s: 1.3 }} />
        <Chip inF={10} style={{ left: 120, top: 120 }}>Original basalt, collected after 1869</Chip>
      </Shot>

      <Shot name="Restoration" from={tBlack} to={tVerse}>
        <Plate id="mesha_full" box={{ left: 640, top: 80, width: 640, height: 920 }} zoom={[1.08, 1.22]} />
        <Chip inF={10} style={{ left: 120, top: 120 }}>Smooth black infill: the restoration</Chip>
        <Chip inF={f("rebuilt from") - tBlack} style={{ left: 120, top: 210 }}>Text rebuilt from the 1869 paper squeeze</Chip>
      </Shot>

      <Shot name="Moab · sheep country" from={tVerse} to={tRebel}>
        <Photo id="dhiban" from={{ x: 30, y: 55, s: 1.08 }} to={{ x: 22, y: 55, s: 1.2 }} />
        <ObjectLabel inF={8} outF={f("second kings chapter three") - tVerse - 4} title="Tell Dhiban" meta="Ancient Dibon · Mesha's capital, Jordan" />
      </Shot>

      <Shot name="Mesha's side" from={tRebel} to={tOmri}>
        <Photo id="mesha_detail" from={{ x: 20, y: 30, s: 1.12 }} to={{ x: 60, y: 50, s: 1.35 }} />
        {/* the Mesha quote card itself is drawn by the global QuoteOverlay, over this shot */}
      </Shot>

      <Shot name="Omri · Samaria" from={tOmri} to={tMore}>
        <MapView
          cams={[
            { f: 0, lon: 35.95, lat: 31.95, zoom: 8 },
            { f: 200, lon: 35.95, lat: 31.95, zoom: 9 },
          ]}
          labels={[
            { text: "Samaria", lon: PLACES.samaria[0], lat: PLACES.samaria[1], kind: "city", inF: f("samaria") - tOmri },
            { text: "Israel", lon: PLACES.israel[0] - 0.1, lat: PLACES.israel[1] + 0.15, kind: "region", inF: 0 },
            { text: "Moab", lon: PLACES.moab[0], lat: PLACES.moab[1], kind: "region", inF: 0 },
            { text: "Dhiban", lon: PLACES.dhiban[0], lat: PLACES.dhiban[1], kind: "city", inF: 0 },
            { text: "Dead Sea", lon: PLACES.deadSea[0], lat: PLACES.deadSea[1], kind: "water", inF: 0 },
          ]}
        />
        <GlyphCard inF={4} glyphs="𐤏𐤌𐤓𐤉" reading="ʿMRY · Omri" note="Mesha Stele, lines 4–5" style={{ left: 120, bottom: 110 }} />
      </Shot>

      <Shot name="YHWH" from={tMore} to={tHonest}>
        <Photo id="mesha_yhwh" from={{ x: 40, y: 40, s: 1.05 }} to={{ x: 45, y: 45, s: 1.2 }} />
        <GlyphCard inF={f("yhwh") - tMore} glyphs="𐤉𐤄𐤅𐤄" reading="YHWH" note="Mesha Stele, line 18 · the God of Israel, by name" style={{ left: 120, top: 120 }} />
      </Shot>

      <Shot name="Two versions of one war" from={tHonest} to={tBig}>
        <Compare
          title="Two versions of one war"
          left={{ inF: f("mesha says he won") - tHonest, badge: <VoiceBadge voice="enemy" origin="Mesha" size={20} />, text: "“I won.” Israel “has perished forever.”" }}
          right={{
            inF: f("second kings says") - tHonest,
            badge: <Kicker size={22}>The Bible · 2 Kings 3:24–27</Kicker>,
            text: "Israel's army marches deep into Moab — and pulls back only after Mesha sacrifices his own son on the city wall.",
          }}
          footer={{ inF: f("each side tells") - tHonest, text: "Each side tells the story in its own favour." }}
        />
      </Shot>

      <Shot name="Where they agree" from={tBig} to={end + 30}>
        <Photo id="mesha_detail" grade="dim" from={{ x: 50, y: 50, s: 1.2 }} to={{ x: 50, y: 50, s: 1.3 }} />
        <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(11,10,9,0.92), rgba(11,10,9,0.55) 60%, rgba(11,10,9,0.3))" }} />
        <Checklist
          title="The enemy and the Bible"
          items={[
            { inF: f("a moabite king named mesha") - tBig, text: "A Moabite king named Mesha" },
            { inF: f("a revolt against israel") - tBig, text: "A revolt against Israel" },
            { inF: f("a royal house called omri") - tBig, text: "A royal house called Omri" },
          ]}
        />
      </Shot>
    </AbsoluteFill>
  );
};

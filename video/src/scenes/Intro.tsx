import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { chapter } from "../data";
import { fAt } from "../lib/cues";
import { C, F } from "../theme";
import { clamp, CreditLine, easeOut, Kicker, Photo, Plate, Reveal, Shot } from "../components/primitives";
import { IllustrationTag, Tile } from "../components/editorial";
import { VoiceBadge } from "../components/VoiceBadge";

const ID = "intro";

/** Generic "viral proof" cards: typographic mock-ups, not real thumbnails. */
const ClaimsWall: React.FC<{ noahF: number; josephF: number; stampF: number }> = ({ noahF, josephF, stampF }) => {
  const frame = useCurrentFrame();
  const cards = [
    { t: "NOAH'S ARK FOUND?!", hot: noahF },
    { t: "100% PROOF THE BIBLE IS TRUE", hot: 4 },
    { t: "STATUE OF JOSEPH DISCOVERED?", hot: josephF },
    { t: "THEY DON'T WANT YOU TO SEE THIS", hot: 10 },
    { t: "SHOCKING ARK EVIDENCE", hot: noahF + 8 },
    { t: "ARCHAEOLOGISTS STUNNED", hot: 16 },
  ];
  const fade = interpolate(frame, [stampF + 30, stampF + 70], [1, 0.0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#0e0d0c", padding: "130px 120px", flexDirection: "row", flexWrap: "wrap", gap: 36, alignContent: "flex-start" }}>
      {cards.map((c, i) => {
        const a = interpolate(frame, [c.hot, c.hot + 8], [0, 1], { ...clamp, easing: easeOut });
        const stamp = interpolate(frame, [stampF + i * 3, stampF + i * 3 + 8], [0, 1], clamp);
        return (
          <div
            key={i}
            style={{
              position: "relative",
              width: 530,
              height: 380,
              background: i % 2 ? "#2a1610" : "#1a1f2a",
              border: "2px solid rgba(255,255,255,0.08)",
              opacity: a * fade,
              scale: String(0.94 + 0.06 * a),
              rotate: `${((i % 3) - 1) * 1.2}deg`,
              filter: `grayscale(${stamp}) blur(${stamp * 1.5}px)`,
              padding: 34,
              display: "flex",
              alignItems: "flex-end",
            }}
          >
            <div style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 46, lineHeight: 1.05, color: "#fff4c9" }}>{c.t}</div>
            <div
              style={{
                position: "absolute",
                top: 120,
                left: 70,
                rotate: "-9deg",
                opacity: stamp,
                scale: String(1.3 - 0.3 * stamp),
                border: `4px solid ${C.enemy}`,
                color: C.enemy,
                fontFamily: F.sans,
                fontWeight: 600,
                fontSize: 52,
                letterSpacing: 8,
                padding: "6px 22px",
              }}
            >
              UNVERIFIED
            </div>
          </div>
        );
      })}
      <IllustrationTag note="mock-ups of typical claims, not real videos" />
    </AbsoluteFill>
  );
};

export const Intro: React.FC = () => {
  const ch = chapter(ID);
  const f = (p: string, o?: { nth?: number; edge?: "start" | "end" }) => fAt(ch.frame, ID, p, o);
  const end = ch.end.frame - ch.frame;

  const tTonight = f("so tonight");
  const tEvery = f("every object in this video");
  const tKings = f("kings who invaded");
  const tVoices = f("you'll hear two voices");
  const tVerse = f("for every object");
  const tStay = f("and stay to the end");
  const tBack = f("let's go back");

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <Shot name="Claims wall" from={0} to={tTonight}>
        <ClaimsWall noahF={f("noah's ark")} josephF={f("a statue")} stampF={f("most of those claims")} />
      </Shot>

      <Shot name="Gallery" from={tTonight} to={tEvery}>
        <Photo id="louvre311" from={{ x: 50, y: 55, s: 1.02 }} to={{ x: 50, y: 50, s: 1.18 }} />
      </Shot>

      <Shot name="Every object is real" from={tEvery} to={tKings}>
        <AbsoluteFill style={{ padding: "120px 150px", background: `radial-gradient(ellipse at 50% 40%, #1a1713, ${C.bg} 75%)` }}>
          <Reveal inF={0}>
            <Kicker size={26}>Every object in this film</Kicker>
            <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 76, color: C.ink, marginTop: 6 }}>is real — and in a museum.</div>
          </Reveal>
          <div style={{ display: "flex", gap: 34, marginTop: 50 }}>
            <Tile id="obelisk" inF={f("it sits in a museum") - tEvery} w={385} h={360} pos="cover" focus="50% 40%" caption="Black Obelisk" />
            <Tile id="taylor_prism" inF={f("it sits in a museum") - tEvery + 8} w={385} h={360} focus="50% 60%" caption="Taylor Prism" />
            <Tile id="cyrus" inF={f("dug up") - tEvery} w={385} h={360} caption="Cyrus Cylinder" />
            <Tile id="ketef_hinnom" inF={f("mainstream archaeologists") - tEvery} w={385} h={360} caption="Ketef Hinnom scrolls" />
          </div>
        </AbsoluteFill>
      </Shot>

      <Shot name="Who made them" from={tKings} to={tVoices}>
        <AbsoluteFill style={{ padding: "150px 150px", flexDirection: "row", gap: 40, background: C.bg }}>
          <Tile id="obelisk" inF={0} w={520} h={560} kicker="Kings who invaded" caption="Assyria · Black Obelisk" focus="50% 35%" />
          <Tile id="bab_chronicle" inF={f("emperors who deported") - tKings} w={520} h={560} kicker="Emperors who deported" caption="Babylon · Babylonian Chronicle" focus="50% 45%" />
          <Tile id="pilate" inF={f("roman officials") - tKings} w={520} h={560} kicker="Officials who executed" caption="Rome · the Pilate Stone" />
        </AbsoluteFill>
      </Shot>

      <Shot name="Two voices" from={tVoices} to={tVerse}>
        <TwoVoices
          enemyF={f("the enemy's record") - tVoices}
          judahF={f("and judah's own voice") - tVoices}
          potF={f("scratched on pottery") - tVoices}
          silverF={f("rolled up in silver") - tVoices}
          caveF={f("hidden in caves") - tVoices}
        />
      </Shot>

      <Shot name="Rules: verse + meter" from={tVerse} to={tStay}>
        <Photo id="louvre311" grade="dim" from={{ x: 50, y: 50, s: 1.2 }} to={{ x: 50, y: 50, s: 1.28 }} />
        <Reveal inF={6} outF={f("evidence meter") - tVerse - 12} style={{ position: "absolute", left: 120, top: 330, width: 900 }}>
          <Kicker size={24}>For every object</Kicker>
          <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 76, color: C.ink, marginTop: 8, lineHeight: 1.05 }}>
            the exact verse it connects to
          </div>
          <div style={{ marginTop: 34, padding: "22px 30px", background: C.panel, borderLeft: `3px solid ${C.brass}`, width: 620 }}>
            <Kicker size={20}>2 Kings 3:4 · KJV</Kicker>
            <div style={{ fontFamily: F.serifItalic, fontStyle: "italic", fontSize: 34, color: C.ink, marginTop: 10 }}>
              “And Mesha king of Moab was a sheepmaster…”
            </div>
          </div>
        </Reveal>
      </Shot>

      <Shot name="The last object" from={tStay} to={tBack}>
        <HeelTease boneF={f("human heel bone") - tStay} nailF={f("roman nail") - tStay} />
      </Shot>

      <Shot name="Back to the stone" from={tBack} to={end + 30}>
        <Plate id="mesha_full" box={{ left: 640, top: 90, width: 640, height: 900 }} zoom={[1.08, 1.0]} />
      </Shot>
    </AbsoluteFill>
  );
};

const TwoVoices: React.FC<{ enemyF: number; judahF: number; potF: number; silverF: number; caveF: number }> = (p) => (
  <AbsoluteFill style={{ flexDirection: "row", background: C.bg }}>
    <div style={{ flex: 1, padding: "120px 70px 0 120px", borderRight: `1px solid ${C.hair}` }}>
      <Reveal inF={p.enemyF}>
        <VoiceBadge voice="enemy" size={26} />
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 64, color: C.ink, marginTop: 22 }}>Carved in stone, to brag</div>
      </Reveal>
      <div style={{ marginTop: 40 }}>
        <Tile id="taylor_prism" inF={p.enemyF + 6} w={730} h={500} focus="50% 70%" caption="Sennacherib's annals · Taylor Prism" />
      </div>
    </div>
    <div style={{ flex: 1, padding: "120px 120px 0 70px" }}>
      <Reveal inF={p.judahF}>
        <VoiceBadge voice="judah" size={26} />
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 64, color: C.ink, marginTop: 22 }}>…answering back</div>
      </Reveal>
      <div style={{ display: "flex", gap: 22, marginTop: 40 }}>
        <Tile id="lachish_letter3" inF={p.potF} w={232} h={500} focus="50% 40%" caption="on pottery" />
        <Tile id="ketef_hinnom" inF={p.silverF} w={232} h={500} focus="30% 50%" caption="rolled up in silver" />
        <Tile id="qumran_cave" inF={p.caveF} w={232} h={500} caption="hidden in caves" />
      </div>
    </div>
  </AbsoluteFill>
);

const HeelTease: React.FC<{ boneF: number; nailF: number }> = ({ boneF, nailF }) => {
  const frame = useCurrentFrame();
  const light = interpolate(frame, [boneF - 10, boneF + 40], [0.12, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ backgroundColor: "#050404" }}>
      <AbsoluteFill style={{ opacity: light }}>
        <Photo id="heel" from={{ x: 50, y: 50, s: 1.25 }} to={{ x: 47, y: 48, s: 1.45 }} credit={false} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 48% 48%, rgba(0,0,0,0) ${18 + 30 * light}%, rgba(5,4,4,0.95) ${40 + 40 * light}%)` }} />
      <Reveal inF={nailF} style={{ position: "absolute", left: 120, bottom: 110 }}>
        <Kicker size={24}>The last object</Kicker>
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 70, color: C.ink, marginTop: 8 }}>A heel bone. A Roman nail.</div>
      </Reveal>
      <CreditLine id="heel" />
    </AbsoluteFill>
  );
};

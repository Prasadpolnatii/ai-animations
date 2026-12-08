import React from "react";
import { AbsoluteFill } from "remotion";
import { chapter } from "../data";
import { fAt } from "../lib/cues";
import { C, F } from "../theme";
import { MapView, PLACES } from "../components/MapView";
import { Kicker, Photo, Plate, Reveal, Shot } from "../components/primitives";
import { ShatteringStele, SqueezeTear } from "../components/illustrations";
import { VoiceBadge } from "../components/VoiceBadge";

const ID = "cold_open";

export const ColdOpen: React.FC = () => {
  const ch = chapter(ID);
  const f = (p: string, o?: { nth?: number; edge?: "start" | "end" }) => fAt(ch.frame, ID, p, o);
  const end = ch.end.frame - ch.frame;

  const tStone = f("a group of tribesmen");
  const tRather = f("they would rather destroy");
  const tSqueeze = f("but shortly before");
  const tTorn = f("that torn piece of paper");
  const tExtra = f("and what it says");
  const tBecause = f("because this stone");

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <Shot name="Map · Dhiban 1869" from={0} to={tStone} fadeIn={20}>
        <MapView
          cams={[
            { f: 0, lon: 38.5, lat: 32.2, zoom: 1.15 },
            { f: f("what is now jordan"), lon: 35.75, lat: 31.55, zoom: 11 },
            { f: tStone + 20, lon: 35.8, lat: 31.5, zoom: 13 },
          ]}
          labels={[
            { text: "Dead Sea", lon: PLACES.deadSea[0], lat: PLACES.deadSea[1], kind: "water", inF: f("east of the dead sea") },
            { text: "Dhiban", lon: PLACES.dhiban[0], lat: PLACES.dhiban[1], kind: "city", inF: f("east of the dead sea") + 18 },
            { text: "Jordan (today)", lon: 36.35, lat: 31.15, kind: "modern", inF: f("what is now jordan") },
          ]}
          highlights={[{ name: "Jordan", inF: f("what is now jordan") - 10, color: C.brass }]}
        />
        <Reveal inF={8} style={{ position: "absolute", left: 120, top: 120 }}>
          <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 96, color: C.ink, lineHeight: 1 }}>November 1869</div>
          <Kicker size={26} style={{ marginTop: 18 }}>Dhiban · east of the Dead Sea</Kicker>
        </Reveal>
      </Shot>

      <Shot name="Illustration · fire and shatter" from={tStone} to={tRather}>
        <ShatteringStele fireF={f("build a fire") - tStone} crackF={f("cracks") - tStone} shatterF={f("shatters") - tStone} />
      </Shot>

      <Shot name="Tell Dhiban today" from={tRather} to={tSqueeze}>
        <Photo id="dhiban" grade="dim" from={{ x: 40, y: 60, s: 1.05 }} to={{ x: 55, y: 55, s: 1.16 }} tag="Tell Dhiban today" />
      </Shot>

      <Shot name="Illustration · the squeeze" from={tSqueeze} to={tTorn}>
        <SqueezeTear
          pressF={f("pressed wet paper") - tSqueeze}
          tearF={f("tore the paper off") - tSqueeze}
          settleF={f("ripped") - tSqueeze}
        />
      </Shot>

      <Shot name="Transcription" from={tTorn} to={tExtra}>
        <Plate id="mesha_schema" box={{ left: 580, top: 50, width: 760, height: 880 }} zoom={[1, 1.06]} imgStyle={{ filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.7)) sepia(0.25)" }} />
      </Shot>

      <Shot name="Letters, close" from={tExtra} to={tBecause}>
        <Photo id="mesha_detail" from={{ x: 30, y: 40, s: 1.15 }} to={{ x: 55, y: 45, s: 1.32 }} />
      </Shot>

      <Shot name="The stele, revealed" from={tBecause} to={end + 120}>
        <Plate id="mesha_full" box={{ left: 1000, top: 90, width: 640, height: 900 }} zoom={[1.0, 1.04]} />
        <div style={{ position: "absolute", left: 160, top: 360, width: 760 }}>
          <Reveal inF={f("israel's enemy") - tBecause}>
            <VoiceBadge voice="enemy" origin="Moab" size={24} />
          </Reveal>
          <Reveal inF={f("and it names") - tBecause} style={{ marginTop: 34 }}>
            <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 84, lineHeight: 1.05, color: C.ink }}>
              It names Israel's king.
            </div>
          </Reveal>
        </div>
      </Shot>
    </AbsoluteFill>
  );
};

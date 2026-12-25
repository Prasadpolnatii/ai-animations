import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { Watermark } from "../components/Watermark";
import { shot } from "../timeline";
import { Captions, CaptionVeil } from "./Captions";
import { HookTitle } from "./HookTitle";
import { Prayer } from "./Prayer";
import { SingIt } from "./SingIt";
import { Verse } from "./Verse";

/** Everything that lies on top of the pictures. Transparent, so it can also be drawn alone (scripts/piece.sh). */
export const Words: React.FC = () => (
  <AbsoluteFill>
    <Sequence name="Hook title" {...shot("hook")}>
      <HookTitle />
    </Sequence>
    <CaptionVeil />
    <Sequence name="Prayer" {...shot("bells")}>
      <Prayer />
    </Sequence>
    <Sequence name="Verse" {...shot("page")}>
      <Verse />
    </Sequence>
    <Sequence name="Sing it" {...shot("strike")}>
      <SingIt />
    </Sequence>
    <Captions />
    <Watermark />
  </AbsoluteFill>
);

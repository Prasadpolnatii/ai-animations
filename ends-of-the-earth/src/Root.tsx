import React from "react";
import { Composition } from "remotion";
import { Film, Pictures } from "./film/Film";
import { Look, LOOK_COUNT } from "./film/Look";
import { Words } from "./film/Words";
import score from "./score.json";

export const Root: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={score.duration * score.fps} fps={score.fps} width={1080} height={1920} />
    <Composition id="Pictures" component={Pictures} durationInFrames={score.duration * score.fps} fps={score.fps} width={1080} height={1920} />
    <Composition id="Words" component={Words} durationInFrames={score.duration * score.fps} fps={score.fps} width={1080} height={1920} />
    <Composition id="Look" component={Look} durationInFrames={LOOK_COUNT} fps={30} width={1080} height={1920} />
  </>
);

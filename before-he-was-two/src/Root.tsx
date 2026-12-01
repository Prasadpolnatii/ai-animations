import React from "react";
import { Composition, Folder, Still } from "remotion";
import { Film } from "./Film";
import { ThumbnailGlobe, ThumbnailWide } from "./ThumbnailGlobe";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDE, WIDTH } from "./timeline";
import { SHOT_COMPONENTS } from "./shots";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BeforeHeWasTwo" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Folder name="Covers">
      {WIDE ? <Still id="ThumbnailWide" component={ThumbnailWide} width={1920} height={1080} /> : <Still id="ThumbnailGlobe" component={ThumbnailGlobe} width={WIDTH} height={HEIGHT} />}
    </Folder>
    <Folder name="Shots">
      {Object.entries(SHOT_COMPONENTS).map(([id, C]) => (
        <Composition key={id} id={`Shot-${id}`} component={C} durationInFrames={300} fps={FPS} width={WIDTH} height={HEIGHT} />
      ))}
    </Folder>
  </>
);

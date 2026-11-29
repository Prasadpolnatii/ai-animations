import React from "react";
import { Composition, Folder, Still } from "remotion";
import { TwelveApostles } from "./TwelveApostles";
import { Thumbnail, ThumbnailWide } from "./Thumbnail";
import { ThumbnailGlobe, ThumbnailGlobeQ } from "./ThumbnailGlobe";
import { Intro } from "./scenes/Intro";
import { MapScene } from "./scenes/MapScene";
import { FPS, HEIGHT, INTRO_FRAMES, TIMELINE_FRAMES, TOTAL_FRAMES, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TwelveApostles"
        component={TwelveApostles}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Folder name="Thumbnails">
        <Still id="Thumbnail" component={Thumbnail} width={WIDTH} height={HEIGHT} />
        <Still id="ThumbnailWide" component={ThumbnailWide} width={1920} height={1080} />
        <Still id="ThumbnailGlobe" component={ThumbnailGlobe} width={WIDTH} height={HEIGHT} />
        <Still id="ThumbnailGlobeQ" component={ThumbnailGlobeQ} width={WIDTH} height={HEIGHT} />
      </Folder>
      <Folder name="TwelveApostles-Scenes">
        <Composition id="Intro" component={Intro} durationInFrames={INTRO_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="Map" component={MapScene} durationInFrames={TIMELINE_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
      </Folder>
    </>
  );
};

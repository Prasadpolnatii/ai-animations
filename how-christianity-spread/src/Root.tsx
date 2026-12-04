import React from "react";
import { Composition, Folder } from "remotion";
import { Film } from "./Film";
import { Thumbnail } from "./Thumbnail";
import { ShortCover, ThumbA, ThumbB, ThumbC } from "./Thumbnails";
import { TRAILER_FRAMES, Trailer } from "./Trailer";
import { AtlanticShot, CrossingShot } from "./sea/Shots";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="EndsOfTheEarth" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Thumbnail" component={Thumbnail} durationInFrames={1} fps={FPS} width={1920} height={1080} />
    <Composition id="ThumbA" component={ThumbA} durationInFrames={1} fps={FPS} width={1920} height={1080} />
    <Composition id="ThumbB" component={ThumbB} durationInFrames={1} fps={FPS} width={1920} height={1080} />
    <Composition id="ThumbC" component={ThumbC} durationInFrames={1} fps={FPS} width={1920} height={1080} />
    <Composition id="ShortCover" component={ShortCover} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="Trailer" component={Trailer} durationInFrames={TRAILER_FRAMES} fps={FPS} width={1080} height={1920} />
    <Folder name="Shots">
      <Composition id="Shot-Atlantic" component={AtlanticShot} durationInFrames={300} fps={FPS} width={WIDTH} height={HEIGHT} />
      <Composition id="Shot-Crossing" component={CrossingShot} durationInFrames={300} fps={FPS} width={WIDTH} height={HEIGHT} />
    </Folder>
  </>
);

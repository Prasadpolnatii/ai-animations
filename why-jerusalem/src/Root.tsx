import React from "react";
import { Composition, Folder } from "remotion";
import { ColdOpen, SCENES } from "./ColdOpen";
import { Chapter } from "./ep/Chapter";
import { CHAPTER_DEFS } from "./ep/chapters";
import { chapterFrames, Episode, EPISODE_FRAMES } from "./Episode";
import { FPS, scene, TOTAL_FRAMES } from "./timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="Episode" component={Episode} durationInFrames={EPISODE_FRAMES} fps={FPS} width={1920} height={1080} />
      <Composition id="ColdOpen" component={ColdOpen} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
      <Folder name="Chapters">
        {CHAPTER_DEFS.map((d) => (
          <Composition key={d.id} id={`Chapter-${d.id}`} component={() => <Chapter def={d} />} durationInFrames={chapterFrames(d.id)} fps={FPS} width={1920} height={1080} />
        ))}
      </Folder>
      <Folder name="ColdOpen-Scenes">
        {SCENES.map(({ name, component }) => (
          <Composition key={name} id={`Scene-${name}`} component={component} durationInFrames={scene(name).duration} fps={FPS} width={1920} height={1080} />
        ))}
      </Folder>
    </>
  );
};

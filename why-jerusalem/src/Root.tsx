import React from "react";
import { Composition, Folder } from "remotion";
import { ColdOpen, SCENES } from "./ColdOpen";
import { FPS, scene, TOTAL_FRAMES } from "./timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="ColdOpen" component={ColdOpen} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
      <Folder name="ColdOpen-Scenes">
        {SCENES.map(({ name, component }) => (
          <Composition key={name} id={`Scene-${name}`} component={component} durationInFrames={scene(name).duration} fps={FPS} width={1920} height={1080} />
        ))}
      </Folder>
    </>
  );
};

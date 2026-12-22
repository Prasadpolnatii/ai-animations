import React from "react";
import { Composition, Folder } from "remotion";
import { SCENE_COMPONENTS, SoundSyncVideo } from "./SoundSyncVideo";
import { DURATION, FPS, SCENES } from "./timing";

const size = { width: 1920, height: 1080, fps: FPS };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="SoundSync"
      component={SoundSyncVideo}
      durationInFrames={DURATION}
      {...size}
    />
    <Folder name="Scenes">
      {(Object.keys(SCENES) as (keyof typeof SCENES)[]).map((id) => (
        <Composition
          key={id}
          id={`scene-${id}`}
          component={SCENE_COMPONENTS[id]}
          durationInFrames={SCENES[id].duration}
          {...size}
        />
      ))}
    </Folder>
  </>
);

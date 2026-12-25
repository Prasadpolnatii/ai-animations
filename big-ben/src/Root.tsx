import React from "react";
import { Composition } from "remotion";
import { Film } from "./film/Film";
import { Words } from "./film/Words";
import { Pictures } from "./pictures/Pictures";
import { FPS, HEIGHT, shot, TOTAL, WIDTH } from "./timeline";

const size = { fps: FPS, width: WIDTH, height: HEIGHT };

export const Root: React.FC = () => (
  <>
    <Composition
      id="BigBen"
      component={Film}
      durationInFrames={TOTAL}
      {...size}
    />
    <Composition
      id="Words"
      component={Words}
      durationInFrames={TOTAL}
      {...size}
    />
    <Composition
      id="Pictures"
      component={Pictures}
      durationInFrames={TOTAL - shot("city").from}
      {...size}
    />
  </>
);

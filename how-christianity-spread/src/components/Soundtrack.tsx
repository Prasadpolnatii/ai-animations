import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, staticFile } from "remotion";
import { SFX } from "../scenes";
import { VO_CUES } from "../timeline";

// Narration: the four ElevenLabs v4 takes, split into the 44 scene lines (audio/split_vo.py), each at
// its own place on the timeline. Music: the four Google Flow Music cues (to come). Sound effects:
// earshot (public/audio/sfx), placed in src/scenes.ts.

export const Narration: React.FC = () => (
  <>
    {VO_CUES.map((c) => (
      <Sequence key={c.id} name={`vo ${c.id}`} from={c.from} durationInFrames={c.frames + 4} layout="none">
        <Audio src={staticFile(`audio/vo/${c.id}.wav`)} volume={1} />
      </Sequence>
    ))}
  </>
);

export const Effects: React.FC = () => (
  <>
    {SFX.map((s, i) => (
      <Sequence key={i} name={`sfx ${s.file}`} from={Math.max(0, s.f)} layout="none">
        <Audio src={staticFile(`audio/${s.file}.wav`)} volume={s.volume} />
      </Sequence>
    ))}
  </>
);

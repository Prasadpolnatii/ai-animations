import { Audio } from "@remotion/media";
import React from "react";
import { interpolate, staticFile } from "remotion";
import { CUES, LINES } from "./timing";

/** Voice files start one frame before their first word. */
const VOICE_PREROLL = 1;
const VOICE_VOLUME = 0.95;
/** Turns the whole mix down together, leaving headroom for the big hits. */
const MASTER = 0.88;

/** Plays every voice line and sound cue from the timing file. */
export const Soundtrack: React.FC = () => (
  <>
    {Object.entries(LINES).map(([id, line]) =>
      line.voice ? (
        <Audio
          key={id}
          name={`Voice: ${id}`}
          from={line.at - VOICE_PREROLL}
          src={staticFile(`voice/${line.voice}.wav`)}
          volume={VOICE_VOLUME * MASTER}
        />
      ) : null,
    )}
    {CUES.map(({ sfx, at, volume, until }, i) => (
      <Audio
        key={`${sfx}-${at}-${i}`}
        name={sfx}
        from={at}
        durationInFrames={until === undefined ? undefined : until - at}
        src={staticFile(`sfx/${sfx}.wav`)}
        volume={
          until === undefined
            ? volume * MASTER
            : (f) =>
                interpolate(
                  f,
                  [until - at - 6, until - at],
                  [volume * MASTER, 0],
                  {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  },
                )
        }
      />
    ))}
  </>
);

import React from "react";
import { AbsoluteFill, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import manifestJson from "../../data/broll.json";
import { Sfx, SfxName } from "../../components/Sfx";
import { F, FPS } from "../time";

type Entry = { file: string; kind: "video" | "image"; dur: number };
const MANIFEST = manifestJson as Record<string, Entry>;

export type BrollInsert = {
  id: string;
  /** Manifest id of the file to play, when one clip feeds two inserts. Defaults to id. */
  clip?: string;
  /** Seconds into the clip to start from (skip a bad stretch). */
  offset?: number;
  /** Fixed playback rate; default stretches the clip over the slot (never below 0.6×). */
  rate?: number;
  /** Chapter seconds. */
  at: number;
  until: number;
  /** Still-image camera move: push-in direction (-1..1 for x/y drift). */
  drift?: [number, number];
  /** Optional sound bed under the insert. */
  sfx?: { name: SfxName; volume?: number };
};

/** Slowest playback we allow to stretch a short clip over its slot. */
const MIN_RATE = 0.6;
const FADE = 0.25;

/** The time span an insert really covers, given the clip the user supplied. */
const entry = (b: BrollInsert) => MANIFEST[b.clip ?? b.id];

/** Playback rate for a video insert over `want` seconds. */
const rateFor = (b: BrollInsert, m: Entry, want: number) =>
  b.rate ?? Math.max(MIN_RATE, Math.min(1, (m.dur - (b.offset ?? 0)) / want));

export const brollSpan = (b: BrollInsert): [number, number] | null => {
  const m = entry(b);
  if (!m) return null;
  const want = b.until - b.at;
  const dur = m.kind === "video" ? Math.min(want, (m.dur - (b.offset ?? 0)) / rateFor(b, m, want)) : want;
  return [b.at, b.at + dur];
};

const Body: React.FC<{ b: BrollInsert; m: Entry; dur: number }> = ({ b, m, dur }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const fade = Math.min(
    interpolate(t, [0, FADE], [0, 1], { extrapolateRight: "clamp" }),
    interpolate(t, [dur - FADE, dur], [1, 0], { extrapolateLeft: "clamp" }),
  );
  const p = t / dur;
  // Slow push-in for stills, a hint of one for video so cuts feel "shot".
  const scale = m.kind === "image" ? 1.04 + 0.1 * p : 1.02 + 0.03 * p;
  const [dx, dy] = b.drift ?? [0.4, -0.2];
  const tx = dx * 30 * p;
  const ty = dy * 20 * p;
  const media: React.CSSProperties = {
    position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
    transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
    // Match the episode's warm, slightly faded film print.
    filter: "sepia(0.18) saturate(0.88) contrast(1.06) brightness(0.97)",
  };
  return (
    <AbsoluteFill style={{ opacity: fade, backgroundColor: "#000", overflow: "hidden" }}>
      {m.kind === "video" ? (
        <OffthreadVideo
          src={staticFile(m.file)}
          muted
          trimBefore={Math.round((b.offset ?? 0) * FPS)}
          playbackRate={rateFor(b, m, dur)}
          style={media}
        />
      ) : (
        <Img src={staticFile(m.file)} style={media} />
      )}
      {/* Warm toe + soft vignette so the insert sits inside the paper world. */}
      <AbsoluteFill style={{ background: "rgba(90,60,25,0.10)", mixBlendMode: "multiply" }} />
      <AbsoluteFill
        style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(10,6,2,0.5) 100%)" }}
      />
    </AbsoluteFill>
  );
};

/** Renders every insert whose file exists in public/broll (see scripts/scan_broll.mjs). */
export const BrollLayer: React.FC<{ inserts: BrollInsert[] }> = ({ inserts }) => (
  <>
    {inserts.map((b) => {
      const span = brollSpan(b);
      if (!span) return null;
      const m = entry(b)!;
      const dur = span[1] - span[0];
      return (
        <Sequence key={b.id} from={F(span[0])} durationInFrames={F(dur)} name={b.id} premountFor={30}>
          <Body b={b} m={m} dur={dur} />
          {b.sfx ? <Sfx name={b.sfx.name} at={0} volume={b.sfx.volume ?? 0.5} /> : null}
        </Sequence>
      );
    })}
  </>
);

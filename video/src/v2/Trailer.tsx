/**
 * Vertical trailer (1080x1920) for YouTube Shorts and Instagram Reels.
 * Eight narration lines from the film over the real photos / reconstruction plates they are about, word-synced
 * captions, and an end card. Cut + audio: tools/cuts/trailer.py -> src/v2/cuts/trailer.json; mix with
 * tools/make_proof_audio.py. Safe zones: nothing important in the bottom 22 % or under the right-hand buttons.
 */
import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { assets } from "../data";
import cut from "./cuts/trailer.json";
import { FilmGrainLite, LightShafts } from "./fx";
import { F2, T } from "./theme2";

const FPS = 30;
const fr = (s: number) => Math.round(s * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
type Shot = { t: number; end: number; kind: string; id?: string; pos?: string };
type Word = { t0: number; t1: number; w: string; hot: boolean };
type Group = { t0: number; t1: number; words: Word[] };
const RED = "#E0503C";

const srcOf = (s: Shot) => (s.kind === "plate" ? `img/v2/g/${s.id}.jpg` : `img/v2/g/${assets[s.id!].src.split("/").pop()!.replace(/\.jpg$/, "")}.jpg`);

const Tag: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", left: 60, top: 300, fontFamily: F2.impact, fontWeight: 800, fontSize: 22, letterSpacing: "0.2em", color: "rgba(244,238,226,0.85)", border: "1.5px solid rgba(244,238,226,0.6)", padding: "4px 10px", textShadow: "0 1px 4px rgba(0,0,0,0.9)" }}>
    {text}
  </div>
);

const ShotView: React.FC<{ s: Shot; i: number }> = ({ s, i }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = f / Math.max(1, durationInFrames);
  const z = 1.06 + 0.1 * p;
  const dx = (i % 2 ? 1 : -1) * 30 * p;
  const fade = interpolate(f, [0, 5], [0, 1], clamp);
  const a = s.kind === "photo" ? assets[s.id!] : undefined;
  return (
    <AbsoluteFill style={{ background: "#06151a", opacity: fade }}>
      <AbsoluteFill style={{ transform: `translate3d(${dx}px,0,0) scale(${z})` }}>
        <Img src={staticFile(srcOf(s))} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: s.pos }} />
      </AbsoluteFill>
      <LightShafts angle={20} strength={0.28} count={3} seed={`tr${i}`} />
      {s.kind === "plate" ? <Tag text="RECONSTRUCTION" /> : a?.kind === "replica" ? <Tag text="REPLICA · ISRAEL MUSEUM" /> : null}
      {a ? (
        <div style={{ position: "absolute", right: 60, top: 304, maxWidth: 560, textAlign: "right", fontFamily: F2.impact, fontWeight: 500, fontSize: 18, color: "rgba(244,238,226,0.75)", textShadow: "0 1px 4px rgba(0,0,0,0.9)" }}>{a.credit}</div>
      ) : null}
    </AbsoluteFill>
  );
};

const Caption: React.FC<{ g: Group }> = ({ g }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: f, fps, config: { damping: 14, stiffness: 260, mass: 0.6 } });
  const now = g.t0 + f / FPS;
  const len = g.words.reduce((n, w) => n + w.w.length + 1, 0);
  const size = Math.min(112, 1900 / Math.max(8, len));
  return (
    <div style={{ position: "absolute", left: 70, right: 140, top: 1080, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 22px", transform: `scale(${0.85 + 0.15 * pop})`, opacity: Math.min(1, pop * 2) }}>
      {g.words.map((w, i) => {
        const on = now >= w.t0 - 0.03;
        return (
          <span key={i} style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: size, lineHeight: 1.08, textTransform: "uppercase", color: w.hot ? RED : on ? "#F4EEE2" : "rgba(244,238,226,0.45)", textShadow: "0 6px 26px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.9)" }}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

export const CLICK_F = 64; // end-card frame of the click (the mixer places its sound at the same moment)

const Cursor: React.FC<{ f: number }> = ({ f }) => {
  const move = interpolate(f, [44, CLICK_F - 4], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const down = interpolate(f, [CLICK_F - 2, CLICK_F, CLICK_F + 4], [1, 0.82, 1], clamp);
  const op = interpolate(f, [40, 46, 120, 132], [0, 1, 1, 0], clamp);
  const x = 990 - 330 * move, y = 1500 - 420 * move;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: op, transform: `scale(${down})`, transformOrigin: "0 0", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.6))" }}>
      <svg width={64} height={84} viewBox="0 0 32 42"><path d="M2 2 L2 34 L10 26 L15 39 L21 36 L16 24 L28 24 Z" fill="#F4EEE2" stroke="#16130F" strokeWidth={2} strokeLinejoin="round" /></svg>
    </div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const press = interpolate(f, [CLICK_F - 1, CLICK_F + 1, CLICK_F + 7], [1, 0.93, 1], clamp);
  const ring = interpolate(f, [CLICK_F, CLICK_F + 14], [0, 1], clamp);
  const s1 = spring({ frame: f - 4, fps, config: { damping: 16, stiffness: 160 } });
  const s2 = spring({ frame: f - 16, fps, config: { damping: 16, stiffness: 160 } });
  const s3 = spring({ frame: f - 34, fps, config: { damping: 14, stiffness: 200 } });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 60% at 50% 40%, #174450 0%, #0b2229 60%, #06151a 100%)" }}>
      <Img src={staticFile("img/v2/g/mesha_full.jpg")} style={{ position: "absolute", left: 0, top: 560, width: 1080, height: 1360, WebkitMaskImage: "linear-gradient(180deg, transparent 0%, black 28%, black 78%, transparent 100%)", maskImage: "linear-gradient(180deg, transparent 0%, black 28%, black 78%, transparent 100%)", objectFit: "cover", objectPosition: "50% 30%", opacity: 0.28, transform: `scale(${1.04 + 0.03 * (f / 150)})` }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,21,26,0.95) 0%, rgba(6,21,26,0.2) 55%, rgba(6,21,26,0.9) 100%)" }} />
      <LightShafts angle={20} strength={0.35} count={3} seed="end" />
      <div style={{ position: "absolute", left: 70, right: 70, top: 330, textAlign: "center" }}>
        <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 30, letterSpacing: "0.22em", color: T.amber, opacity: s1 }}>14 REAL OBJECTS · TWO VOICES</div>
        <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 124, lineHeight: 0.95, color: "#F4EEE2", textTransform: "uppercase", marginTop: 30, opacity: s1, transform: `translateY(${(1 - s1) * 40}px)` }}>Israel's enemies</div>
        <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 124, lineHeight: 0.95, color: RED, textTransform: "uppercase", opacity: s1, transform: `translateY(${(1 - s1) * 40}px)` }}>wrote these</div>
        <div style={{ fontFamily: F2.display, fontWeight: 800, fontStyle: "italic", fontSize: 68, color: "#F4EEE2", marginTop: 26, opacity: s2, transform: `translateY(${(1 - s2) * 30}px)` }}>— and Israel wrote back.</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 1040, textAlign: "center", opacity: s3, transform: `scale(${0.9 + 0.1 * s3})` }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 22, transform: `scale(${press})`, boxShadow: `0 0 0 ${18 * ring}px rgba(224,80,60,${0.45 * (1 - ring)})`, background: RED, color: "#F4EEE2", fontFamily: F2.impact, fontWeight: 900, fontSize: 58, padding: "16px 38px", letterSpacing: "0.04em" }}>
          <svg width={58} height={42} viewBox="0 0 58 42"><rect x={0} y={0} width={58} height={42} rx={11} fill="#F4EEE2" /><path d="M23 12 L39 21 L23 30 Z" fill={RED} /></svg>
          WATCH ON YOUTUBE
        </div>
        <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 40, color: "#F4EEE2", marginTop: 26 }}>The full 31-minute documentary</div>
      </div>
      <Cursor f={f} />
    </AbsoluteFill>
  );
};

export const Trailer: React.FC = () => {
  const shots = cut.shots as Shot[];
  const groups = cut.captions as Group[];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shots.map((s, i) => (
        <Sequence key={i} from={fr(s.t)} durationInFrames={fr(s.end) - fr(s.t)}>
          {s.kind === "end" ? <EndCard /> : <ShotView s={s} i={i} />}
        </Sequence>
      ))}
      {/* legibility: soft dark bands top and behind the captions */}
      <Sequence from={0} durationInFrames={fr(cut.end.at)}>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.55) 62%, rgba(0,0,0,0.35) 80%, rgba(0,0,0,0) 100%)" }} />
        <div style={{ position: "absolute", left: 60, right: 60, top: 190, fontFamily: F2.impact, fontWeight: 800, fontSize: 30, letterSpacing: "0.2em", color: T.amber, textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>WRITTEN BY THE ENEMY</div>
      </Sequence>
      {groups.map((g, i) => (
        <Sequence key={`c${i}`} from={fr(g.t0)} durationInFrames={Math.max(1, fr(g.t1) - fr(g.t0))}>
          <Caption g={g} />
        </Sequence>
      ))}
      <FilmGrainLite opacity={0.06} />
    </AbsoluteFill>
  );
};

export const TRAILER_FRAMES = fr(cut.duration);

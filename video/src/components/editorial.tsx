import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { assets } from "../data";
import { C, F } from "../theme";
import { clamp, CreditScrim, easeOut, Kicker, Reveal, Tag } from "./primitives";
import { Voice, VoiceBadge } from "./VoiceBadge";

/** Museum wall label, lower-left. */
export const ObjectLabel: React.FC<{
  inF: number;
  outF?: number;
  title: string;
  meta: string;
  voice?: Voice;
  origin?: string;
}> = ({ inF, outF, title, meta, voice, origin }) => (
  <Reveal inF={inF} outF={outF} style={{ position: "absolute", left: 120, bottom: 110 }}>
    <div style={{ padding: "30px 40px 32px", background: C.panel, borderLeft: `3px solid ${C.brass}`, maxWidth: 860 }}>
      {voice ? (
        <div style={{ marginBottom: 16 }}>
          <VoiceBadge voice={voice} origin={origin} size={19} />
        </div>
      ) : null}
      <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 60, lineHeight: 1.04, color: C.ink, textWrap: "balance" }}>{title}</div>
      <div style={{ fontFamily: F.sans, fontWeight: 400, fontSize: 24, letterSpacing: "0.03em", color: C.inkDim, marginTop: 14 }}>{meta}</div>
    </div>
  </Reveal>
);

/** A short caption chip on top of an image ("Original basalt fragments"). */
export const Chip: React.FC<{ inF: number; outF?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({
  inF,
  outF,
  style,
  children,
}) => (
  <Reveal inF={inF} outF={outF} style={{ position: "absolute", ...style }}>
    <div
      style={{
        padding: "14px 22px",
        background: C.panel,
        borderLeft: `3px solid ${C.brass}`,
        fontFamily: F.sans,
        fontWeight: 400,
        fontSize: 30,
        color: C.ink,
      }}
    >
      {children}
    </div>
  </Reveal>
);

/** Letters in the stele's own alphabet (typeset in Noto Sans Phoenician) with a reading. */
export const GlyphCard: React.FC<{
  inF: number;
  outF?: number;
  glyphs: string;
  reading: string;
  note: string;
  style?: React.CSSProperties;
  font?: "phoenician" | "hebrew";
  kicker?: string;
}> = ({ inF, outF, glyphs, reading, note, style, font = "phoenician", kicker = "In the stele's own alphabet · typeset" }) => (
  <Reveal inF={inF} outF={outF} style={{ position: "absolute", ...style }}>
    <div style={{ padding: "30px 40px 32px", background: C.panel, border: `1px solid ${C.hair}`, borderTop: `3px solid ${C.enemy}` }}>
      <Kicker size={18} color={C.muted}>{kicker}</Kicker>
      <div style={{ fontFamily: font === "hebrew" ? F.hebrew : F.phoenician, fontSize: font === "hebrew" ? 104 : 120, color: C.ink, lineHeight: 1.25, marginTop: 10, direction: "rtl" }}>{glyphs}</div>
      <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 56, color: C.brass, marginTop: 6 }}>{reading}</div>
      <div style={{ fontFamily: F.sans, fontSize: 24, color: C.inkDim, marginTop: 8 }}>{note}</div>
    </div>
  </Reveal>
);

/** Two voices on one event, side by side. */
export const Compare: React.FC<{
  title: string;
  kicker?: string;
  left: { inF: number; badge: React.ReactNode; text: string };
  right: { inF: number; badge: React.ReactNode; text: string };
  footer?: { inF: number; text: string };
}> = ({ title, kicker = "The honest part", left, right, footer }) => {
  const Col: React.FC<{ inF: number; badge: React.ReactNode; text: string; color: string }> = ({ inF, badge, text, color }) => (
    <Reveal inF={inF} style={{ flex: 1 }}>
      <div style={{ height: 470, padding: "40px 44px", background: C.panel, borderTop: `3px solid ${color}` }}>
        {badge}
        <div style={{ fontFamily: F.serif, fontWeight: 500, fontSize: 48, lineHeight: 1.24, color: C.ink, marginTop: 32, textWrap: "pretty" }}>{text}</div>
      </div>
    </Reveal>
  );
  return (
    <AbsoluteFill style={{ padding: "150px 120px 0", background: `radial-gradient(ellipse at 50% 30%, #1b1814, ${C.bg} 70%)` }}>
      <Reveal inF={0}>
        <Kicker size={26}>{kicker}</Kicker>
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 76, lineHeight: 1.04, color: C.ink, marginTop: 12 }}>{title}</div>
      </Reveal>
      <div style={{ display: "flex", gap: 48, marginTop: 44 }}>
        <Col {...left} color={C.enemy} />
        <Col {...right} color={C.brass} />
      </div>
      {footer ? (
        <Reveal inF={footer.inF} style={{ marginTop: 40, textAlign: "center" }}>
          <div style={{ fontFamily: F.serifItalic, fontStyle: "italic", fontSize: 46, color: C.inkDim }}>{footer.text}</div>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/** Points of agreement that tick on the spoken phrase. */
export const Checklist: React.FC<{ title: string; items: Array<{ inF: number; text: string }>; style?: React.CSSProperties }> = ({
  title,
  items,
  style,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 120, top: 250, width: 900, ...style }}>
      <Reveal inF={0}>
        <Kicker size={24}>Where they agree</Kicker>
        <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 70, color: C.ink, marginTop: 8, lineHeight: 1.05 }}>{title}</div>
      </Reveal>
      {items.map((it, i) => {
        const a = interpolate(f, [it.inF, it.inF + 12], [0, 1], { ...clamp, easing: easeOut });
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 26, marginTop: i === 0 ? 50 : 28, opacity: a, translate: `${(1 - a) * 20}px 0px` }}>
            <svg width="46" height="46" viewBox="0 0 46 46">
              <circle cx="23" cy="23" r="21" fill="none" stroke={C.green} strokeWidth="2.5" />
              <path d="M13 24 L20 31 L34 15" fill="none" stroke={C.green} strokeWidth="4" strokeLinecap="round" strokeDasharray="40" strokeDashoffset={40 * (1 - a)} />
            </svg>
            <div style={{ fontFamily: F.sans, fontWeight: 400, fontSize: 38, color: C.ink }}>{it.text}</div>
          </div>
        );
      })}
    </div>
  );
};

/** A small framed photo tile with caption + credit (for grids / triptychs). */
export const Tile: React.FC<{
  id: string;
  inF: number;
  w: number;
  h: number;
  caption?: string;
  kicker?: string;
  pos?: "cover" | "contain";
  focus?: string;
}> = ({ id, inF, w, h, caption, kicker, pos = "cover", focus = "50% 50%" }) => {
  const f = useCurrentFrame();
  const a = interpolate(f, [inF, inF + 14], [0, 1], { ...clamp, easing: easeOut });
  const s = interpolate(f, [inF, inF + 240], [1.0, 1.06], clamp);
  return (
    <div style={{ width: w, opacity: a, translate: `0px ${(1 - a) * 22}px` }}>
      {kicker ? <Kicker size={20} style={{ marginBottom: 10 }}>{kicker}</Kicker> : null}
      <div style={{ width: w, height: h, overflow: "hidden", background: "#100e0c", border: `1px solid ${C.hair}` }}>
        <Img
          src={staticFile(assets[id].src)}
          style={{ width: "100%", height: "100%", objectFit: pos, objectPosition: focus, scale: String(s) }}
        />
      </div>
      {caption ? <div style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 22, color: C.ink, marginTop: 12, lineHeight: 1.25 }}>{caption}</div> : null}
      <div style={{ fontFamily: F.sans, fontSize: 15, color: "rgba(237,230,216,0.55)", marginTop: 6 }}>
        {assets[id].kind === "replica" ? <Tag>Replica</Tag> : null} {assets[id].credit}
      </div>
    </div>
  );
};

export const IllustrationTag: React.FC<{ note?: string; label?: string }> = ({ note, label = "Illustration" }) => (
  <>
    <CreditScrim />
    <div style={{ position: "absolute", right: 40, bottom: 34, display: "flex", gap: 12, alignItems: "center" }}>
      <Tag>{label}</Tag>
      {note ? <span style={{ fontFamily: F.mono, fontSize: 15, letterSpacing: "0.04em", color: "rgba(237,230,216,0.86)" }}>{note}</span> : null}
    </div>
  </>
);

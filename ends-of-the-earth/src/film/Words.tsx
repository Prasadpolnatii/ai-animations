import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import captions from "../captions.json";
import { inter, montserrat } from "../fonts";
import { project, SITES, viewOf, type LatLon } from "../stage/geo";
import { M, OLIVES, sceneAt } from "./scenes";
import { clamp, curve, during, easeOut, lerp, ramp } from "./track";

const GOLD = "#F5C736";
const IVORY = "#fff3df";
const SHADOW = "0 4px 20px rgba(0,0,0,.85), 0 2px 5px rgba(0,0,0,.75), 0 0 54px rgba(0,0,0,.55)";
const km = (n: number) => Math.round(n).toLocaleString("en-US");

const useTime = () => useCurrentFrame() / useVideoConfig().fps;

/** Darkens the picture just enough for the words to read. */
const Veil: React.FC = () => {
  const t = useTime();
  const top = Math.max(during(t, 15.5, 21, 0.3), during(t, M.chart - 0.2, 26, 0.3), during(t, M.city, 38.2, 0.2), 0.7 * during(t, 50.8, 53.8, 0.4), 0.5);
  const low = 1 - 0.75 * Math.max(during(t, 5.4, 6.5, 0.3), during(t, M.city - 0.2, M.city + 0.4, 0.15), 1 - ramp(t, 2.1, 2.5));
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, rgba(4,10,14,${0.62 * top}) 0%, rgba(4,10,14,${0.34 * top}) 20%, rgba(4,10,14,0) 38%, rgba(4,10,14,0) 46%, rgba(4,10,14,${0.06 * low}) 54%, rgba(4,10,14,${0.2 * low}) 62%, rgba(4,10,14,${0.38 * low}) 70%, rgba(4,10,14,${0.48 * low}) 80%, rgba(4,10,14,${0.66 * low}) 100%)`,
      }}
    />
  );
};

/** The question that opens the film, with a sight closing in on the spot. */
const Hook: React.FC = () => {
  const t = useTime();
  if (t > M.impact) return null;
  const lock = easeOut(t, 0.15, 1.35);
  const size = lerp(860, 230, lock);
  const words: [string, number, boolean][] = [
    ["IF YOU", 0, false],
    ["DUG A HOLE", 0.12, false],
    ["RIGHT HERE", 0.98, true],
  ];
  const gone = 1 - ramp(t, 2.28, 2.5);
  return (
    <AbsoluteFill style={{ opacity: gone }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform={`translate(540 960) rotate(${lerp(70, 0, lock)})`} fill="none" stroke="white" strokeWidth={9} opacity={ramp(t, 0.05, 0.3)} strokeLinecap="round" style={{ filter: "drop-shadow(0 0 14px rgba(0,0,0,.9))" }}>
          <circle r={size / 2} strokeDasharray={`${size * 0.55} ${size * 0.2354}`} />
          {[0, 90, 180, 270].map((a) => (
            <line key={a} x1={size / 2 + 14} x2={size / 2 + 58} transform={`rotate(${a})`} />
          ))}
          <circle r={11 + 6 * Math.sin(t * 16) ** 2} fill={GOLD} stroke="none" opacity={ramp(t, 1.0, 1.2)} />
        </g>
      </svg>
      <div style={{ position: "absolute", top: 300, width: "100%", textAlign: "center", fontFamily: montserrat, fontWeight: 900, fontSize: 152, lineHeight: 0.98, letterSpacing: -5, whiteSpace: "nowrap", textShadow: SHADOW }}>
        {words.map(([text, at, gold]) => {
          const k = at === 0 ? 1 : easeOut(t, at, at + 0.22);
          return (
            <div key={text} style={{ color: gold ? GOLD : "white", opacity: k, scale: String(lerp(1.3, 1, k)) }}>
              {text}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** The narration, a card at a time and a word at a time. Times come from audio/voice.py. */
const Captions: React.FC = () => {
  const t = useTime();
  const card = captions.find((c) => t >= c.from - 0.03 && t < c.to);
  if (!card) return null;
  const last = card.from > M.cta;
  return (
    <AbsoluteFill style={{ top: 1330, height: 260, alignItems: "center", justifyContent: "center", opacity: 1 - ramp(t, card.to - 0.1, card.to) }}>
      <div style={{ width: 920, textAlign: "center", textWrap: "balance", fontFamily: montserrat, fontWeight: 850, fontSize: last ? 104 : 88, lineHeight: 1.08, letterSpacing: -2, color: "white", textShadow: SHADOW }}>
        {card.words.map((w, i) => {
          const k = easeOut(t, w.at - 0.03, w.at + 0.17);
          return (
            <React.Fragment key={i}>
              {i ? " " : null}
              <span style={{ display: "inline-block", color: w.gold ? GOLD : undefined, opacity: clamp(k * 1.6), translate: `0 ${(1 - k) * 20}px`, scale: String(lerp(0.88, 1, k)) }}>{w.text}</span>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Card: React.FC<{ show: number; top?: number; children: React.ReactNode }> = ({ show, top = 300, children }) =>
  show <= 0 ? null : (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", opacity: show, translate: `0 ${(1 - show) * -16}px`, textShadow: SHADOW, color: "white" }}>
      {children}
    </div>
  );
const Label: React.FC<{ children: React.ReactNode; gold?: boolean }> = ({ children, gold }) => (
  <div style={{ fontFamily: inter, fontWeight: 700, fontSize: 38, letterSpacing: 7, color: gold ? GOLD : IVORY, textTransform: "uppercase" }}>{children}</div>
);
const Big: React.FC<{ children: React.ReactNode; size?: number; gold?: boolean; spacing?: number }> = ({ children, size = 150, gold, spacing = -3 }) => (
  <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.02, letterSpacing: spacing, color: gold ? GOLD : "white", fontVariantNumeric: "tabular-nums" }}>{children}</div>
);
const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ fontFamily: inter, fontWeight: 700, fontSize: 54, letterSpacing: -0.5, color: IVORY, marginTop: 10 }}>{children}</div>;

/** How deep the camera is, with the real layers of the planet. */
const Depth: React.FC = () => {
  const t = useTime();
  const show = during(t, M.impact + 0.12, M.burst - 0.12, 0.12);
  if (show <= 0) return null;
  const x = clamp((t - M.impact) / (M.water - M.impact));
  const d = 12742 * (ramp(x, 0, 1) * 0.5 + x * 0.5);
  const down = d < 6371 ? d : 12742 - d;
  const layer = down < 35 ? "Crust" : down < 2891 ? "Mantle" : down < 5150 ? "Outer core" : "Inner core";
  return (
    <Card show={show}>
      <Label gold>{x >= 1 ? "Water" : layer}</Label>
      <Big size={138}>{km(d)} km</Big>
    </Card>
  );
};

/** What is written at the top of the picture, one card at a time. */
const Cards: React.FC = () => {
  const t = useTime();
  const facts: [number, string][] = [
    [M.rapa, "French Polynesia"],
    [16.95, "451 people (2022 census)"],
    [18.2, "No airport"],
    [19.25, "A ship about every two months"],
  ];
  const fact = [...facts].reverse().find(([at]) => t >= at);
  const away = curve(t, [[11.0, 464], [12.1, 427], [13.6, 93], [14.6, 16], [15.4, 0]]);
  const gauge = easeOut(t, M.gauge + 0.05, M.gauge + 1.5);
  const year = Math.round(curve(t, [[54.0, 30], [55.2, 34], [M.rome - 0.05, 60], [M.rome + 0.3, 62], [M.britain - 0.03, 314], [M.britain + 0.35, 314.4], [M.sail + 0.02, 1796]]));
  const stage = year < 60 ? "After Jesus" : year < 63 ? "The gospel in Rome" : year < 314 ? "Still going" : year === 314 ? "Bishops in Britain" : year < 1796 ? "Still going" : t < 59.6 ? "The ship Duff leaves London" : t < M.tahiti ? "The ship Duff" : "Tahiti";
  return (
    <>
      <Depth />
      <Card show={during(t, 8.0, 10.1)}>
        <Label>South Pacific Ocean</Label>
        <Big size={76} spacing={-1}>31.78° S&nbsp; 144.76° W</Big>
      </Card>
      <Card show={during(t, 11.0, 15.3)}>
        <Label>Nearest people</Label>
        <Big>{km(away)} km</Big>
      </Card>
      <Card show={during(t, M.rapa, 21.0)} top={280}>
        <Big size={236} spacing={14 * (1 - ramp(t, M.rapa, 17)) - 2}>RAPA</Big>
        {fact ? (
          <div style={{ opacity: ramp(t, fact[0], fact[0] + 0.2) }}>
            <Note>{fact[1]}</Note>
          </div>
        ) : null}
      </Card>
      <Chart />
      <Card show={during(t, M.city + 0.02, 38.1, 0.12, 0.3)} top={300}>
        <Big size={146} gold spacing={lerp(8, -3, easeOut(t, M.city, 37.6))}>JERUSALEM</Big>
      </Card>
      <Card show={during(t, M.inCity, M.closed + 0.9)}>
        <div style={{ fontFamily: montserrat, fontWeight: 850, fontSize: 62, letterSpacing: 0, color: GOLD }}>Acts 1:8</div>
      </Card>
      <Card show={during(t, M.gauge, M.rewind)}>
        <Label>From Jerusalem to Rapa</Label>
        <Big size={132}>{km(19551 * gauge)} km</Big>
        <div style={{ position: "relative", width: 780, height: 18, marginTop: 18, borderRadius: 9, background: "rgba(255,243,223,.26)" }}>
          <div style={{ width: `${(19551 / 20015) * 100 * gauge}%`, height: "100%", borderRadius: 9, background: GOLD }} />
        </div>
        <Note>Farthest possible: 20,015 km</Note>
      </Card>
      <Card show={during(t, M.rewind + 0.25, M.last, 0.25, 0.2)}>
        <Label gold>{stage}</Label>
        <Big size={184}>{t < M.rome + 0.4 ? `AD ${year}` : t >= M.tahiti ? "1797" : year}</Big>
      </Card>
      <Card show={during(t, 64.9, M.choir)}>
        <Label gold>Teachers land on Rapa</Label>
        <Big size={184}>1826</Big>
      </Card>
      <Card show={ramp(t, 74.2, 74.5) * (1 - ramp(t, 76.7, 77))} top={320}>
        <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 48, color: "#1b0d08", background: GOLD, padding: "18px 42px", borderRadius: 60, textShadow: "none" }}>Comment your city</div>
      </Card>
    </>
  );
};

/** The chart placing, as a card with a moving level meter. */
const Chart: React.FC = () => {
  const t = useTime();
  const show = during(t, M.chart - 0.1, 26.0, 0.2, 0.25);
  if (show <= 0) return null;
  const k = easeOut(t, M.chart + 0.05, M.chart + 0.4);
  return (
    <Card show={show} top={290}>
      <div style={{ width: 880, padding: "34px 44px 38px", borderRadius: 34, background: "rgba(10,22,27,.80)", border: "2px solid rgba(255,243,223,.20)", display: "flex", alignItems: "center", gap: 36, textAlign: "left", textShadow: "none" }}>
        <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: 210, lineHeight: 0.86, color: GOLD, scale: String(lerp(1.7, 1, k)), opacity: k }}>1</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: inter, fontWeight: 700, fontSize: 29, letterSpacing: 2, whiteSpace: "nowrap", color: "rgba(255,243,223,.85)" }}>BILLBOARD WORLD ALBUMS</div>
          <div style={{ fontFamily: montserrat, fontWeight: 850, fontSize: 74, letterSpacing: -2, color: "white", marginTop: 6 }}>Rapa Iti</div>
          <div style={{ fontFamily: inter, fontWeight: 600, fontSize: 36, whiteSpace: "nowrap", color: IVORY }}>The Tahitian Choir · Feb 1993</div>
        </div>
        <svg width={92} height={120}>
          {[0, 1, 2, 3].map((i) => {
            const h = 26 + 88 * Math.abs(Math.sin(t * (4.2 + i * 1.3) + i * 1.9)) * k;
            return <rect key={i} x={i * 25} y={118 - h} width={15} height={h} rx={5} fill={GOLD} />;
          })}
        </svg>
      </div>
    </Card>
  );
};

/** A name pinned to a real place, following the camera. */
const Pin: React.FC<{ at: LatLon; altitude: number; from: number; to: number; rise: number; children: string }> = ({ at, altitude, from, to, rise, children }) => {
  const t = useTime();
  const show = during(t, from, to, 0.35, 0.3);
  if (show <= 0) return null;
  const scene = sceneAt(t);
  const site = SITES[scene.site];
  const p = project(viewOf(site, scene.cam), site.point(at, altitude), 1080 / 1920, 5);
  if (!p) return null;
  const [x, y] = [p.x * 1080, p.y * 1920];
  const up = rise * easeOut(t, from, from + 0.5);
  return (
    <AbsoluteFill style={{ opacity: show }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <line x1={x} y1={y} x2={x} y2={y - up} stroke={IVORY} strokeWidth={4} />
        <circle cx={x} cy={y} r={11} fill={GOLD} stroke="rgba(0,0,0,.5)" strokeWidth={3} />
      </svg>
      <div style={{ position: "absolute", left: clamp(x, 250, 830), top: y - up - 78, translate: "-50% 0", whiteSpace: "nowrap", fontFamily: montserrat, fontWeight: 800, fontSize: 48, color: "white", textShadow: SHADOW }}>{children}</div>
    </AbsoluteFill>
  );
};

/** Channel mark, bottom right. */
const Watermark: React.FC = () => (
  <div style={{ position: "absolute", right: 56, bottom: 62, fontFamily: "Oswald", fontWeight: 500, fontSize: 34, color: "#fff6e4", opacity: 0.6, textShadow: "0 2px 10px rgba(0,0,0,.6)" }}>@CalledtoServe</div>
);

export const Words: React.FC = () => (
  <AbsoluteFill>
    <Veil />
    <Pin at={OLIVES} altitude={1.1} from={38.0} to={42.2} rise={170}>
      Mount of Olives
    </Pin>
    <Cards />
    <Hook />
    <Captions />
    <Watermark />
  </AbsoluteFill>
);

import { useId } from 'react';

// Chibi / anime-style heroes drawn in SVG. viewBox is 120 x 172; the hero stands on y≈152.
const INK = '#14122b';
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' };
const rad = (d) => (d * Math.PI) / 180;

function starPoints(cx, cy, outer, inner) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = rad(-90 + i * 36);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** Shared body: legs, torso, arms, optional delivery box held in both hands. */
function Body({ c, carrying, chest, back, flames }) {
  const w = c.wide ? 8 : 0;
  const armW = c.wide ? 18 : 13;
  const shoulders = [32 - w, 88 + w];
  const angles = carrying ? [-28, 28] : [16, -16];
  const hands = shoulders.map((sx, i) => [sx - 30 * Math.sin(rad(angles[i])), 92 + 30 * Math.cos(rad(angles[i]))]);

  return (
    <>
      {back}
      {flames && (
        <g className="flame">
          <path d="M44 150 Q50 174 57 150 Z" fill="#ff7b00" />
          <path d="M47 150 Q50 165 54 150 Z" fill="#ffe14d" />
          <path d="M63 150 Q70 174 76 150 Z" fill="#ff7b00" />
          <path d="M66 150 Q70 165 73 150 Z" fill="#ffe14d" />
        </g>
      )}
      {/* legs + boots */}
      <rect x="45" y="114" width="13" height="32" rx="6" fill={c.leg} {...S} />
      <rect x="62" y="114" width="13" height="32" rx="6" fill={c.leg} {...S} />
      {c.feet === 'bare' ? (
        <>
          <ellipse cx="49" cy="148" rx="10" ry="5.5" fill={c.leg} {...S} />
          <ellipse cx="71" cy="148" rx="10" ry="5.5" fill={c.leg} {...S} />
        </>
      ) : (
        <>
          <rect x="42" y="138" width="17" height="13" rx="6" fill={c.boot} {...S} />
          <rect x="61" y="138" width="17" height="13" rx="6" fill={c.boot} {...S} />
        </>
      )}
      {/* torso */}
      <rect x={38 - w} y="82" width={44 + 2 * w} height="42" rx="14" fill={c.torso} {...S} />
      {chest}
      {carrying && (
        <g>
          <rect x={38 - w / 2} y="103" width={44 + w} height="26" rx="4" fill="#ff8a1f" {...S} />
          <rect x={38 - w / 2} y="103" width={44 + w} height="8" rx="3" fill="#ffb347" {...S} />
          <circle cx="60" cy="119" r="6.5" fill="#fff" stroke={INK} strokeWidth="2" />
          <polygon points={starPoints(60, 119.5, 5, 2.2)} fill="#ef2b3c" />
        </g>
      )}
      {/* arms */}
      {shoulders.map((sx, i) => (
        <g key={i} transform={`rotate(${angles[i]} ${sx} 92)`}>
          <rect x={sx - armW / 2} y="86" width={armW} height="34" rx={armW / 2} fill={c.arm} {...S} />
        </g>
      ))}
      {hands.map(([hx, hy], i) => (
        <circle key={i} cx={hx} cy={hy} r={c.wide ? 9 : 7} fill={c.hand} {...S} />
      ))}
    </>
  );
}

function WebDash({ uid, carrying }) {
  const red = '#e8233a';
  const blue = '#1f5fd6';
  const line = '#7d0b19';
  return (
    <>
      <Body
        carrying={carrying}
        c={{ leg: blue, boot: red, torso: blue, arm: blue, hand: red }}
        chest={
          <>
            <path d="M46 83 L74 83 L70 123 L50 123 Z" fill={red} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <g stroke={INK} strokeWidth="1.8" strokeLinecap="round">
              <path d="M57 92 l-7 -4 M57 95 l-8 0 M57 98 l-7 4 M63 92 l7 -4 M63 95 l8 0 M63 98 l7 4" />
            </g>
            <ellipse cx="60" cy="95" rx="3.2" ry="5.5" fill={INK} />
          </>
        }
      />
      <defs>
        <clipPath id={`${uid}h`}>
          <circle cx="60" cy="48" r="38" />
        </clipPath>
      </defs>
      <circle cx="60" cy="48" r="38" fill={red} />
      <g clipPath={`url(#${uid}h)`} stroke={line} strokeWidth="1.6" fill="none" opacity="0.8">
        {[0, 30, 60, 90, 120, 150].map((a) => (
          <line
            key={a}
            x1={60 - 50 * Math.cos(rad(a))}
            y1={48 - 50 * Math.sin(rad(a))}
            x2={60 + 50 * Math.cos(rad(a))}
            y2={48 + 50 * Math.sin(rad(a))}
          />
        ))}
        {[11, 22, 33].map((r) => (
          <circle key={r} cx="60" cy="48" r={r} />
        ))}
      </g>
      <circle cx="60" cy="48" r="38" fill="none" {...S} />
      <g className="blink">
        <path d="M27 44 Q35 25 54 42 Q50 61 31 57 Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d="M93 44 Q85 25 66 42 Q70 61 89 57 Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d="M33 41 Q38 34 45 38" stroke="#bfe6ff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M87 41 Q82 34 75 38" stroke="#bfe6ff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>
    </>
  );
}

function CaptainComet({ carrying }) {
  const blue = '#2453d6';
  const red = '#e8233a';
  const gold = '#ffd23f';
  const skin = '#ffd8b0';
  return (
    <>
      <Body
        carrying={carrying}
        c={{ leg: blue, boot: red, torso: blue, arm: blue, hand: skin }}
        back={
          <path
            className="cape"
            d="M40 84 Q28 120 14 152 Q38 143 60 152 Q82 143 106 152 Q92 120 80 84 Z"
            fill={red}
            {...S}
          />
        }
        chest={
          <>
            <rect x="38" y="111" width="44" height="7" fill={gold} stroke={INK} strokeWidth="2.5" />
            <circle cx="60" cy="96" r="10.5" fill={gold} stroke={INK} strokeWidth="2.5" />
            <polygon points={starPoints(60, 96.5, 7.5, 3.2)} fill={red} stroke={INK} strokeWidth="1.2" />
          </>
        }
      />
      <circle cx="60" cy="50" r="36" fill={skin} {...S} />
      <path d="M23 52 Q17 11 60 11 Q103 11 97 52 Q92 31 76 26 Q68 36 52 29 Q36 30 23 52 Z" fill="#1b1b2f" {...S} />
      <path d="M60 29 q-10 4 -5 12 q3 4 8 1" fill="none" stroke="#1b1b2f" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M36 42 q8 -5 16 -1 M68 41 q8 -4 16 1" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <g className="blink">
        {[45, 75].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="56" rx="7.5" ry="10" fill="#1d3fae" stroke={INK} strokeWidth="2.5" />
            <ellipse cx={x} cy="58" rx="4" ry="5.5" fill="#0b1440" />
            <circle cx={x - 3} cy="52" r="3" fill="#fff" />
            <circle cx={x + 2.5} cy="61" r="1.4" fill="#fff" />
          </g>
        ))}
      </g>
      <ellipse cx="35" cy="68" rx="5" ry="3" fill="#ff8fa3" opacity="0.65" />
      <ellipse cx="85" cy="68" rx="5" ry="3" fill="#ff8fa3" opacity="0.65" />
      <path d="M52 73 Q60 81 68 73" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />
    </>
  );
}

function IronBlaze({ uid, carrying, flames }) {
  const red = '#d61f2c';
  const gold = '#f5b82e';
  const glow = '#7df9ff';
  return (
    <>
      <defs>
        <filter id={`${uid}g`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>
      <Body
        carrying={carrying}
        flames={flames}
        c={{ leg: gold, boot: red, torso: red, arm: red, hand: gold }}
        chest={
          <>
            <path d="M46 83 Q60 90 74 83" stroke={gold} strokeWidth="3" fill="none" />
            <rect x="50" y="106" width="20" height="14" rx="4" fill={gold} stroke={INK} strokeWidth="2" />
            <circle className="glow" cx="60" cy="95" r="12" fill={glow} filter={`url(#${uid}g)`} />
            <circle cx="60" cy="95" r="7.5" fill="#e9feff" stroke={INK} strokeWidth="2.5" />
            <circle cx="60" cy="95" r="3.5" fill={glow} />
          </>
        }
      />
      <circle cx="60" cy="48" r="38" fill={red} {...S} />
      <path d="M60 10 L60 26" stroke="#9e1220" strokeWidth="3" />
      <path d="M30 40 Q60 30 90 40 L86 70 Q78 86 60 88 Q42 86 34 70 Z" fill={gold} {...S} />
      <g className="glow">
        <path d="M37 50 L55 53 L53 60 L39 58 Z" fill={glow} filter={`url(#${uid}g)`} />
        <path d="M83 50 L65 53 L67 60 L81 58 Z" fill={glow} filter={`url(#${uid}g)`} />
      </g>
      <path d="M37 50 L55 53 L53 60 L39 58 Z" fill="#e9feff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M83 50 L65 53 L67 60 L81 58 Z" fill="#e9feff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M50 75 L70 75 M40 64 L46 71 M80 64 L74 71" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}

function MegaSmash({ carrying }) {
  const green = '#43b047';
  const skin = '#5cc65f';
  const purple = '#7b3fbf';
  return (
    <>
      <Body
        carrying={carrying}
        c={{ wide: true, leg: skin, torso: green, arm: skin, hand: skin, feet: 'bare' }}
        chest={
          <>
            <path d="M46 94 Q53 100 59 94 M61 94 Q67 100 74 94" stroke="#2c7a31" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M30 112 L90 112 L92 132 L76 127 L68 134 L60 127 L52 134 L44 127 L28 132 Z" fill={purple} {...S} />
          </>
        }
      />
      <circle cx="60" cy="52" r="37" fill={skin} {...S} />
      <path
        d="M24 46 L25 21 L38 30 L41 9 L54 23 L62 6 L70 23 L82 10 L86 29 L98 21 L96 46 Q78 30 60 32 Q40 30 24 46 Z"
        fill="#1f3320"
        {...S}
      />
      <path d="M33 43 L52 49 M87 43 L68 49" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <g className="blink">
        {[44, 76].map((x, i) => (
          <g key={x}>
            <ellipse cx={x} cy="58" rx="8" ry="8.5" fill="#fff" stroke={INK} strokeWidth="2.5" />
            <circle cx={x + (i ? -2 : 2)} cy="59" r="4.5" fill="#10240f" />
            <circle cx={x + (i ? -3.5 : 0.5)} cy="57" r="1.8" fill="#fff" />
          </g>
        ))}
      </g>
      <path d="M44 72 Q60 89 76 72 Z" fill="#fff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M52 73 v6 M60 73 v8 M68 73 v6" stroke={INK} strokeWidth="1.5" />
    </>
  );
}

const ART = { web: WebDash, comet: CaptainComet, iron: IronBlaze, smash: MegaSmash };

export default function HeroArt({ id, size = 120, carrying = false, flames = false, shadow = false, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const Art = ART[id];
  return (
    <svg
      className={`hero-art ${className}`}
      viewBox="0 0 120 172"
      width={size}
      height={(size * 172) / 120}
      role="img"
      aria-label={id}
    >
      {shadow && <ellipse cx="60" cy="162" rx="32" ry="6" fill="rgba(0,0,0,.28)" />}
      <Art uid={uid} carrying={carrying} flames={flames} />
    </svg>
  );
}

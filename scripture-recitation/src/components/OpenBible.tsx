import React from "react";

/** Open Bible seen from the front. `open` 0..1 unfolds the pages, `glow` lights them. */
export const OpenBible: React.FC<{
  open?: number;
  glow: number;
  width: number;
  style?: React.CSSProperties;
}> = ({ open = 1, glow, width, style }) => (
  <svg
    width={width}
    height={width * 0.72}
    viewBox="-150 -118 300 216"
    style={{ overflow: "visible", ...style }}
  >
    <defs>
      <radialGradient id="bible-glow">
        <stop offset="0" stopColor="#ffe7a8" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ffb84a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="page-r" x1="0" x2="1">
        <stop offset="0" stopColor="#d9bd86" />
        <stop offset="1" stopColor="#fff6dd" />
      </linearGradient>
    </defs>
    <ellipse
      cx={0}
      cy={-8}
      rx={190}
      ry={125}
      fill="url(#bible-glow)"
      opacity={open * (0.3 + 0.55 * glow)}
    />
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side * (0.06 + 0.94 * open)} 1)`}>
        <path
          d="M 0 74 C 40 56 92 56 138 70 L 138 -34 C 92 -50 40 -48 0 -28 Z"
          fill="#6b2318"
        />
        <path
          d="M 0 64 C 40 46 88 46 130 60 L 130 -42 C 88 -58 40 -56 0 -36 Z"
          fill="url(#page-r)"
        />
        {[0, 1, 2, 3, 4, 5].map((l) => (
          <path
            key={l}
            d={`M 16 ${-28 + l * 14} C 46 ${-40 + l * 14} 84 ${-41 + l * 14} ${l === 5 ? 86 : 116} ${-32 + l * 14}`}
            stroke="#8a6a3a"
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
            opacity={0.55}
          />
        ))}
      </g>
    ))}
    <path d="M 0 -36 V 74" stroke="#7d5a2a" strokeWidth={3} />
    <path
      d="M 6 -38 C 14 0 4 40 14 96 L 22 86 L 30 94 C 20 40 26 0 16 -42 Z"
      fill="#b3202c"
      opacity={open}
    />
  </svg>
);

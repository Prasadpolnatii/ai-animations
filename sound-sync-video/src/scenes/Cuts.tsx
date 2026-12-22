import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Gradient } from "../components/Gradient";
import { TRACKING, WEIGHT } from "../components/text";
import { COLORS, FONT, GRADIENTS } from "../theme";
import { LINES, MOMENTS, SCENES } from "../timing";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const phrase = (id: keyof typeof LINES) =>
  LINES[id].words.map((w) => w.text).join(" ");

const label: React.CSSProperties = {
  fontFamily: FONT,
  fontWeight: WEIGHT,
  letterSpacing: `${TRACKING}em`,
  lineHeight: 1,
  whiteSpace: "pre",
};

/** Each cut lands slightly too big and settles, like a camera bump. */
const Panel: React.FC<{
  colors: string[];
  seed: number;
  children: React.ReactNode;
}> = ({ colors, seed, children }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Gradient colors={colors} seed={seed} />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          scale: interpolate(frame, [0, 9], [1.14, 1], {
            ...clamp,
            easing: Easing.out(Easing.cubic),
          }),
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** One key sound per character. */
export const TypeIt: React.FC = () => {
  const frame = useCurrentFrame();
  const text = phrase("type");
  const typed = MOMENTS.keys.filter(
    (at) => at - SCENES.type.from <= frame,
  ).length;
  return (
    <Panel colors={GRADIENTS.teal} seed={1}>
      <div
        style={{
          ...label,
          width: 1000,
          height: 330,
          borderRadius: 64,
          backgroundColor: COLORS.white,
          color: COLORS.ink,
          fontSize: 210,
          display: "flex",
          alignItems: "center",
          paddingLeft: 90,
          boxSizing: "border-box",
        }}
      >
        {text.slice(0, typed)}
        <div
          style={{
            width: 12,
            height: 200,
            marginLeft: 18,
            borderRadius: 6,
            backgroundColor: COLORS.ball,
          }}
        />
      </div>
    </Panel>
  );
};

/** Circle, tilted square, pill: one note per change. */
export const ShapeIt: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [first, second] = MOMENTS.morphs.map((at) =>
    spring({
      frame: frame - (at - SCENES.shape.from) + 1,
      fps,
      config: { damping: 12, stiffness: 210, mass: 0.6 },
    }),
  );
  const mix = (a: number, b: number, c: number) =>
    a + (b - a) * first + (c - b) * second;
  return (
    <Panel colors={GRADIENTS.blue} seed={2}>
      <div
        style={{
          position: "absolute",
          width: mix(800, 690, 1140),
          height: mix(800, 690, 380),
          borderRadius: Math.max(0, mix(400, 100, 190)),
          rotate: `${mix(0, 45, 0)}deg`,
          backgroundColor: COLORS.white,
        }}
      />
      <div
        style={{
          ...label,
          position: "relative",
          fontSize: 172,
          color: COLORS.ink,
        }}
      >
        {phrase("shape")}
      </div>
    </Panel>
  );
};

/** The cursor clicks, the button takes off. */
export const ShipIt: React.FC = () => {
  const frame = useCurrentFrame();
  const click = MOMENTS.click - SCENES.ship.from;
  const launch = MOMENTS.launch - SCENES.ship.from;
  const pressed = frame >= click;
  const arrive = interpolate(frame, [0, click - 1], [1, 0], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const fly = interpolate(frame, [launch, launch + 11], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.quad),
  });
  return (
    <Panel colors={GRADIENTS.sun} seed={3}>
      <div
        style={{
          ...label,
          fontSize: 210,
          color: COLORS.white,
          backgroundColor: pressed ? COLORS.ball : COLORS.ink,
          borderRadius: 220,
          padding: "100px 150px 110px",
          scale: `${1 - fly * 0.12} ${
            (pressed
              ? interpolate(
                  frame,
                  [click, click + 2, launch],
                  [0.9, 0.93, 1],
                  clamp,
                )
              : 1) +
            fly * 0.5
          }`,
          translate: `0px ${-1150 * fly}px`,
        }}
      >
        {phrase("ship")}
      </div>
      <svg
        width={150}
        height={150}
        viewBox="0 0 24 24"
        style={{
          position: "absolute",
          left: 1330 + arrive * 420,
          top: 610 + arrive * 330,
          scale: pressed && frame < launch ? "0.86" : "1",
          transformOrigin: "20% 10%",
        }}
      >
        <path
          d="M5 2.5 L19.5 14.2 L12.6 14.9 L9 21 Z"
          fill={COLORS.ink}
          stroke={COLORS.white}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      </svg>
    </Panel>
  );
};

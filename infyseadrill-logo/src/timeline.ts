import { Easing, interpolate } from "remotion";

export const DURATION = 480;

/** Story beats, in frames at 30 fps. */
export const T = {
  signal: 100, // pulse leaves "Infy" for the rig
  seaRise: 95,
  rigBuild: 118,
  powerOn: 166, // signal reaches the rig
  drill: 172,
  seabed: 242, // bit touches the sea floor
  strike: 278, // star is found
  launch: 298, // star shoots up
  drain: 350, // sea falls away, leaving the letters
  land: 394, // star lands on the "i"
} as const;

export const C = {
  infy: "#0278BD",
  navy: "#0B2444",
  gold: "#FBA800",
  cyan: "#39C2F5",
  steel: "#B9D9EA",
} as const;

/** World coordinates share the logo's own pixel space, so nothing has to be re-aligned at the end. */
export const SEA_LEVEL = 1230;
export const SEABED = 3300;
export const POCKET = 3610;
export const PIPE_X = 1636; // centre of the "i"

export const inOut = Easing.bezier(0.65, 0, 0.35, 1);
export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inn = Easing.bezier(0.6, 0, 0.9, 0.4);

export const k = (
  f: number,
  input: number[],
  output: number[],
  easing: (t: number) => number = inOut,
) =>
  interpolate(f, input, output, {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

export const bitY = (f: number) =>
  f < T.seabed
    ? k(f, [T.drill, T.seabed], [1150, SEABED], Easing.bezier(0.5, 0, 0.6, 1))
    : k(f, [T.seabed, T.strike], [SEABED, POCKET - 70], Easing.linear);

export const waterLevel = (f: number) => {
  if (f < 285) return k(f, [T.seaRise, 145], [1750, SEA_LEVEL], out);
  // The camera is at the sea floor when the sea swells over the rig.
  return k(f, [T.drain, 402], [300, 1800], Easing.bezier(0.45, 0, 0.6, 1));
};

export const camera = (f: number) => {
  const cx = k(f, [92, 152, 172, 236, 296, 348], [462, 1090, 1090, 1560, 1560, 1023]);
  const cy = k(f, [92, 152, 176, 246, 280, 300, 348], [1040, 870, 870, 3270, 3480, 3480, 1023]);
  const zoom = Math.exp(
    k(f, [0, 92, 152, 176, 236, 296, 348],
      [1.75, 1.9, 0.78, 0.78, 1.2, 1.3, 0.82].map(Math.log)),
  );
  const grind = k(f, [T.seabed, T.seabed + 6, T.strike], [0, 4, 9]) * (f < T.strike ? 1 : 0);
  const boom = f >= T.strike ? 22 * Math.exp(-(f - T.strike) / 5) : 0;
  const land = f >= T.land ? 9 * Math.exp(-(f - T.land) / 4) : 0;
  const s = grind + boom;
  return {
    cx: cx + Math.sin(f * 2.3) * s,
    cy: cy + Math.sin(f * 3.1 + 1) * s - land * Math.cos((f - T.land) * 1.3),
    zoom,
  };
};

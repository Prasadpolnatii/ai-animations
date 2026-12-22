import { Easing, random } from "remotion";
import { GLYPHS } from "./logo";
import { C, PIPE_X, POCKET, T, inn, k, out } from "./timeline";

const HOME = { x: 1624.4, y: 900.8 };

export const Star: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.strike) return null;
  const apex = 372;
  const y =
    f < apex
      ? f < T.launch
        ? POCKET - k(f, [T.launch - 9, T.launch], [0, -26])
        : k(f, [T.launch, apex], [POCKET + 26, 610], Easing.bezier(0.45, 0, 0.25, 1))
      : k(f, [apex, T.land], [610, HOME.y], inn);
  const x = k(f, [apex - 12, T.land], [PIPE_X, HOME.x]);
  const pop = k(f, [T.strike, T.strike + 14], [0, 1], Easing.out(Easing.back(2.4)));
  const rot = k(f, [T.strike, T.launch, apex, T.land], [-140, 0, 720, 1080], Easing.linear);
  const t = f - T.land;
  const squash = t >= 0 ? 0.2 * Math.exp(-t / 5) * Math.cos(t * 0.8) : 0;
  const trail = k(f, [T.launch, T.launch + 10, apex - 14, apex], [0, 1, 1, 0]);
  const settled = f >= T.land ? 0 : rot;
  const ring = (at: number, cx: number, cy: number, size: number) => {
    const p = k(f, [at, at + 24], [0, 1], out);
    return p > 0 && p < 1 ? (
      <circle cx={cx} cy={cy} r={60 + p * size} fill="none" stroke={C.gold} strokeWidth={22 * (1 - p)} opacity={1 - p} />
    ) : null;
  };
  return (
    <g>
      {ring(T.strike, PIPE_X, POCKET, 640)}
      {ring(T.strike + 6, PIPE_X, POCKET, 420)}
      {ring(T.land, HOME.x, HOME.y, 260)}
      {trail > 0 && (
        <path d={`M${x - 42} ${y}Q${x - 20} ${y + 420} ${x} ${y + 980}Q${x + 20} ${y + 420} ${x + 42} ${y}Z`} fill="url(#trail)" opacity={trail} />
      )}
      <circle cx={x} cy={y} r={250} fill="url(#gold)" opacity={k(f, [T.strike, T.strike + 8, T.land - 26, T.land - 4], [0, 0.9, 0.9, 0])} />
      <g transform={`translate(${x} ${y}) rotate(${settled}) scale(${pop * (1 + squash)} ${pop * (1 - squash)}) translate(${-HOME.x} ${-HOME.y})`}>
        <path d={GLYPHS.star} fill={C.gold} />
        <clipPath id="starClip"><path d={GLYPHS.star} /></clipPath>
        <path clipPath="url(#starClip)" d="M0 700H46L-60 1100H-106Z" transform={`translate(${k(f, [424, 446], [1480, 1860])} 0)`} fill="#FFF3CF" opacity={0.9} />
      </g>
      {t >= 0 && t < 24 && Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + random(`a${i}`);
        const d = 90 + k(t, [0, 24], [0, 90 + random(`d${i}`) * 110], out);
        return <circle key={i} cx={HOME.x + Math.cos(a) * d} cy={HOME.y + Math.sin(a) * d + t * t * 0.12} r={7 * (1 - t / 24)} fill={i % 3 ? C.gold : C.infy} />;
      })}
    </g>
  );
};

import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { BRANCHES, BRANCH_BY_ID, Branch, END_YEAR } from "../data";
import { display } from "../fonts";
import {
  BIRTH_FRAME,
  FORK_DY,
  HEIGHT,
  LABEL_TOP,
  TREE_COMPLETE,
  WIDTH,
  laneX,
  yOf,
  yearAt,
} from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

const GRID_YEARS = [500, 1000, 1500, 1600, 1700, 1800, 1900, 2000];

const BranchPath: React.FC<{ branch: Branch; nowY: number }> = ({ branch, nowY }) => {
  const frame = useCurrentFrame();
  const birth = BIRTH_FRAME[branch.id];
  if (frame < birth) return null;

  const x = laneX(branch.lane);
  const yBirth = yOf(branch.start);
  const parent = branch.parent ? BRANCH_BY_ID[branch.parent] : undefined;
  const forkEndY = parent ? yBirth + FORK_DY : yBirth;
  const lineEnd = Math.min(nowY, yOf(branch.end ?? END_YEAR));

  const fork = interpolate(frame, [birth, birth + 14], [0, 1], { ...clamp, easing: easeOut });
  const forkPath = parent
    ? `M ${laneX(parent.lane)} ${yBirth} C ${laneX(parent.lane)} ${yBirth + FORK_DY} ${x} ${yBirth} ${x} ${forkEndY}`
    : null;
  const showStem = fork >= 1 && lineEnd > forkEndY;

  const ring = interpolate(frame, [birth + 8, birth + 34], [0, 1], { ...clamp, easing: easeOut });
  const dot = interpolate(frame, [birth + 6, birth + 16], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.34, 1.56, 0.64, 1),
  });

  return (
    <g>
      {forkPath ? (
        <>
          <path
            d={forkPath}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - fork}
            stroke={branch.color}
            strokeOpacity={0.22}
            strokeWidth={16}
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={forkPath}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - fork}
            stroke={branch.color}
            strokeWidth={6}
            fill="none"
            strokeLinecap="round"
          />
        </>
      ) : null}
      {showStem ? (
        <>
          <line
            x1={x}
            x2={x}
            y1={forkEndY}
            y2={lineEnd}
            stroke={branch.color}
            strokeOpacity={0.22}
            strokeWidth={16}
            strokeLinecap="round"
          />
          <line
            x1={x}
            x2={x}
            y1={forkEndY}
            y2={lineEnd}
            stroke={branch.color}
            strokeWidth={6}
            strokeLinecap="round"
          />
        </>
      ) : null}
      <circle
        cx={x}
        cy={forkEndY}
        r={10 + ring * 40}
        fill="none"
        stroke={branch.color}
        strokeWidth={3}
        opacity={ring > 0 && ring < 1 ? 1 - ring : 0}
      />
      <circle cx={x} cy={forkEndY} r={9 * dot} fill={branch.color} stroke="#0b0d17" strokeWidth={3} />
    </g>
  );
};

export const Tree: React.FC = () => {
  const frame = useCurrentFrame();
  const year = yearAt(frame);
  const nowY = yOf(year);
  const complete = frame >= TREE_COMPLETE;
  const early = BRANCH_BY_ID.early;

  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{ position: "absolute", inset: 0 }}
    >
      {/* Century grid, revealed as time passes */}
      {GRID_YEARS.map((g) => {
        const y = yOf(g);
        const visible = interpolate(nowY - y, [0, 30], [0, 1], clamp);
        return (
          <g key={g} opacity={visible}>
            <line x1={58} x2={WIDTH - 110} y1={y} y2={y} stroke="#ffffff" strokeOpacity={0.07} strokeWidth={2} />
            <text
              x={8}
              y={y + 7}
              fill="#ffffff"
              fillOpacity={0.4}
              fontFamily={display}
              fontSize={20}
              fontWeight={500}
            >
              {g}
            </text>
          </g>
        );
      })}

      {/* Draw order = birth order, so newer forks sit on top */}
      {BRANCHES.map((b) => (
        <BranchPath key={b.id} branch={b} nowY={nowY} />
      ))}

      {/* Root label */}
      <text
        x={laneX(early.lane) + 22}
        y={yOf(33) + 8}
        fill={early.color}
        fontFamily={display}
        fontSize={24}
        fontWeight={500}
        letterSpacing={1}
        opacity={interpolate(frame, [BIRTH_FRAME.early + 6, BIRTH_FRAME.early + 20], [0, 1], clamp)}
      >
        JERUSALEM, AD 33
      </text>

      {/* "Now" line */}
      {!complete ? (
        <line
          x1={40}
          x2={WIDTH - 110}
          y1={nowY}
          y2={nowY}
          stroke="#ffffff"
          strokeOpacity={0.35}
          strokeWidth={2}
          strokeDasharray="6 10"
        />
      ) : null}

      {/* Present-day baseline */}
      <line
        x1={58}
        x2={WIDTH - 110}
        y1={yOf(END_YEAR)}
        y2={yOf(END_YEAR)}
        stroke="#ffffff"
        strokeOpacity={interpolate(frame, [TREE_COMPLETE - 10, TREE_COMPLETE + 10], [0, 0.5], clamp)}
        strokeWidth={2}
      />
    </svg>
  );
};

// Vertical leaf labels under each branch, reading bottom-to-top.
export const LeafLabels: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {BRANCHES.filter((b) => b.end === undefined).map((b) => {
        const birth = BIRTH_FRAME[b.id];
        const t = interpolate(frame, [birth + 6, birth + 20], [0, 1], { ...clamp, easing: easeOut });
        const glow = interpolate(frame, [birth + 6, birth + 20, birth + 50], [0, 1, 0], clamp);
        return (
          <div
            key={b.id}
            style={{
              position: "absolute",
              left: laneX(b.lane) - 18,
              top: LABEL_TOP,
              width: 36,
              height: 300,
              writingMode: "vertical-rl",
              rotate: "180deg",
              textAlign: "end",
              fontFamily: display,
              fontWeight: 500,
              fontSize: 27,
              lineHeight: "36px",
              letterSpacing: 0.5,
              whiteSpace: "nowrap",
              color: b.color,
              opacity: t,
              translate: `0px ${(1 - t) * -24}px`,
              textShadow: `0 0 ${18 * glow}px ${b.color}`,
            }}
          >
            {b.name}
          </div>
        );
      })}
    </>
  );
};

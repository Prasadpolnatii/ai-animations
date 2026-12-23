import React from "react";
import { Img, staticFile } from "remotion";
import plates from "../plates.json";

export type Box = { left: number; top: number; width: number; height: number };
export type PlateInfo = Partial<Box> & Record<string, unknown>;

export const info = (name: string) =>
  (plates as unknown as Record<string, PlateInfo>)[name] ?? {};

/** A rendered still that fills its parent, or sits where the renderer recorded it. */
export const Plate: React.FC<{ name: string; style?: React.CSSProperties }> = ({
  name,
  style,
}) => {
  const p = info(name);
  const pct = (v: number | undefined, whole: number) =>
    `${(v ?? whole) * 100}%`;
  return (
    <Img
      src={staticFile(`plates/${name}.${name === "sky" ? "jpg" : "png"}`)}
      style={{
        position: "absolute",
        left: pct(p.left, 0),
        top: pct(p.top, 0),
        width: pct(p.width, 1),
        height: pct(p.height, 1),
        ...style,
      }}
    />
  );
};

/** The camera: scales and shifts a layer about a point in it (0-1). */
export const Move: React.FC<{
  children: React.ReactNode;
  scale: number;
  about?: readonly [number, number];
  x?: number;
  y?: number;
  rotate?: number;
}> = ({ children, scale, about = [0.5, 0.5], x = 0, y = 0, rotate = 0 }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      transformOrigin: `${about[0] * 100}% ${about[1] * 100}%`,
      scale: String(scale),
      translate: `${x}px ${y}px`,
      rotate: `${rotate}deg`,
    }}
  >
    {children}
  </div>
);

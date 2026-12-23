import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, useVideoConfig } from "remotion";
import { loadFonts } from "../fonts";
import { World, type Scene } from "./world";

/** One canvas, one world. Draws exactly the given scene; every frame depends on nothing but its props. */
export const Stage: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { width, height } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Loading the map", { timeoutInMilliseconds: 240000 }));
  // follows --scale: a half-size preview draws a quarter of the pixels and reads smaller pictures
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const [w, h] = [Math.round(width * dpr), Math.round(height * dpr)];

  useEffect(() => {
    let live = true;
    (async () => {
      await loadFonts();
      const gl = canvas.current!.getContext("webgl2", { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error("WebGL2 is not available");
      const full = w > 700;
      const made = new World(gl, { width: w, height: h, samples: w > 1500 ? 2 : 4, siteSize: full ? 2048 : 1024, globeSize: full ? 8192 : 4096 });
      await made.load();
      if (!live) return;
      world.current = made;
      setReady(true);
    })().catch((e) => cancelRender(e));
    return () => {
      live = false;
    };
  }, [w, h]);

  useLayoutEffect(() => {
    if (!ready || !world.current) return;
    try {
      world.current.render(scene);
    } catch (e) {
      cancelRender(e);
    }
    continueRender(handle);
  }, [ready, scene, handle]);

  return <canvas ref={canvas} width={w} height={h} style={{ position: "absolute", inset: 0, width, height }} />;
};

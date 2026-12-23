import { useLayoutEffect } from "react";

type Listener = (t: number) => void;
const listeners = new Set<Listener>();

/** Moves the whole scene to time t. Called several times per frame for motion blur. */
export const setSceneTime = (t: number) => listeners.forEach((l) => l(t));

export const useSceneTime = (listener: Listener) =>
  useLayoutEffect(() => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [listener]);

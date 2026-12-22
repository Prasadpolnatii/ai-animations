import { loadFont } from "@remotion/fonts";
import { useEffect, useState } from "react";
import { staticFile, useDelayRender } from "remotion";

export const FONT = "Geist";

export const COLORS = {
  light: "#E8EEEA",
  dark: "#06120E",
  ink: "#0A1A14",
  ball: "#FF4F2E",
  white: "#FFFFFF",
};

export const GRADIENTS = {
  coral: ["#FF4F2E", "#FF8A5C", "#C81E4A", "#FFC29E"],
  teal: ["#0C8F7A", "#5FE0B7", "#04483F", "#B6F2DA"],
  blue: ["#2F49E8", "#7FA6FF", "#141C7A", "#C5DBFF"],
  sun: ["#F5A300", "#FFD65C", "#D9620A", "#FFF0B8"],
};

const fontReady = loadFont({
  family: FONT,
  url: staticFile("fonts/Geist.woff2"),
  weight: "100 900",
});

/** Text is measured to place the ball, so wait for the font before drawing. */
export const useFontReady = () => {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading font"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    fontReady
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [handle, continueRender, cancelRender]);
  return ready;
};

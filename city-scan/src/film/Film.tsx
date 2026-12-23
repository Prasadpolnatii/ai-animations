import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useRemotionEnvironment, useVideoConfig } from "remotion";
import { NoToneMapping } from "three";
import { Buildings } from "../scene/Buildings";
import { Ground } from "../scene/Ground";
import { FilmPipeline } from "../scene/Pipeline";
import { Rain } from "../scene/Rain";
import { Sky } from "../scene/Sky";
import { Traffic } from "../scene/Traffic";
import { useCity } from "../scene/useCity";
import { Hud } from "./Hud";

export const Film: React.FC = () => {
  const { width, height } = useVideoConfig();
  const city = useCity();
  // Render the 3D at the real output size, so --scale=0.33 previews are fast
  const { isRendering } = useRemotionEnvironment();
  const dpr = isRendering ? window.devicePixelRatio : 1;
  return (
    <AbsoluteFill style={{ backgroundColor: "#04060b" }}>
      {city ? (
        <ThreeCanvas width={width} height={height} dpr={dpr} flat linear gl={{ antialias: false, toneMapping: NoToneMapping }}>
          <Sky />
          <Ground city={city} />
          <Buildings city={city} />
          <Traffic city={city} />
          <Rain />
          <FilmPipeline width={Math.round(width * dpr)} height={Math.round(height * dpr)} />
        </ThreeCanvas>
      ) : null}
      <Hud />
    </AbsoluteFill>
  );
};

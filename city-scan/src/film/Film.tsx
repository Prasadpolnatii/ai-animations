import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useRemotionEnvironment, useVideoConfig } from "remotion";
import { NoToneMapping } from "three";
import { Buildings } from "../scene/Buildings";
import { Ground } from "../scene/Ground";
import { FilmPipeline } from "../scene/Pipeline";
import { Rain } from "../scene/Rain";
import { Sky } from "../scene/Sky";
import { Street } from "../scene/Street";
import { Subject } from "../scene/Subject";
import { Traffic } from "../scene/Traffic";
import { useCity } from "../scene/useCity";
import { Hud } from "./Hud";

/** samples: the most moments blended into one frame. More is smoother and slower. */
export type FilmProps = { samples: number };

export const Film: React.FC<FilmProps> = ({ samples }) => {
  const { width, height } = useVideoConfig();
  const city = useCity();
  // Render the 3D at the real output size, so --scale=0.33 previews are fast
  const { isRendering } = useRemotionEnvironment();
  const dpr = isRendering ? window.devicePixelRatio : 1;
  return (
    <AbsoluteFill style={{ backgroundColor: "#04060b" }}>
      {city ? (
        <>
          <ThreeCanvas width={width} height={height} dpr={dpr} flat linear gl={{ antialias: false, toneMapping: NoToneMapping }}>
            <Sky />
            <Ground city={city} />
            <Buildings city={city} />
            <Street city={city} />
            <Traffic city={city} />
            <Subject />
            <Rain />
            <FilmPipeline width={Math.round(width * dpr)} height={Math.round(height * dpr)} samples={samples} />
          </ThreeCanvas>
          <Hud buildings={city.total} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

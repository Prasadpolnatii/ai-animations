import React from "react";
import { BethlehemStar, Camel, Shot3D, Sky, Terrain, fbm } from "../three/kit";

// Matthew 2:1-2, 9: the Magi's caravan crossing the desert under the star, camels in silhouette
// along a dune ridge against the twilight. (Three gifts; the number of travellers is not given:
// the caravan is several camels, not three.)
const dunes = (x: number, z: number) => {
  const ridge = 18 * Math.exp(-(((z + 80 + 10 * Math.sin(x / 50)) / 28) ** 2));
  const ripple = Math.sin(x / 23 + z / 41) * 2.2 + fbm(x / 120, z / 120, 6, 4) * 22;
  return ridge + ripple - 8;
};

export const CaravanShot: React.FC = () => (
  <Shot3D
    exposure={1.15}
    filter="contrast(1.06) saturate(1.05)"
    camera={(t, wide) => {
      const mid = -36 + t * 1.45 - 15;
      return { pos: [mid + 4, 6, 26], look: [mid, wide ? 17 : 21, -80] };
    }}
    scene={(t) => {
      const lead = -36 + t * 1.45;
      const ridgeY = (x: number) => dunes(x, -80 - 10 * Math.sin(x / 50));
      return (
        <>
          <Sky top="#130f33" horizon="#c46a5a" bottom="#20131a" glowDir={[-0.6, 0.02, -1]} glowColor="#e3875e" glowSize={0.85} stars={0.7} twinkleTime={t} />
          <fog attach="fog" args={["#5a3a4c", 250, 1400]} />
          <Terrain size={1400} seg={200} height={dunes} color={(h) => [0.09 + 0.002 * h, 0.06 + 0.001 * h, 0.07]} />
          {[0, 1, 2, 3, 4].map((i) => {
            const x = lead - i * 7.4;
            return (
              <group key={i} position={[x, ridgeY(x) - 0.2, -80 - 10 * Math.sin(x / 50)]} scale={2.1}>
                <Camel t={t} walk={1} seed={i * 1.7} rider={i !== 4} />
              </group>
            );
          })}
          <group position={[60, 210, -520]}>
            <BethlehemStar size={70} brightness={0.95} spin={t * 0.02} />
          </group>
          <hemisphereLight args={["#c88a7a", "#120a12", 0.5]} />
          <directionalLight position={[-300, 10, -400]} intensity={1.2} color="#f0a070" />
        </>
      );
    }}
  />
);

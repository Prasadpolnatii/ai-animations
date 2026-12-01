import React from "react";
import { Donkey, Lantern, Person, Shot3D, Sky, Terrain, ease, fbm, lerp } from "../three/kit";

// Luke 2:4-5: Joseph and Mary on the road at dusk, far off on a ridge, backlit by the last light
// (the donkey is tradition, not in the text). Camera tracks slowly along below the ridge.
const crest = (x: number, z: number) => 24 * Math.exp(-(((z + 70) / 34) ** 2)) + fbm(x / 40, z / 40, 4, 4) * 8 - 4;
const farHills = (x: number, z: number) => fbm(x / 300, z / 300, 8, 5) * 120 - 20;

export const DuskShot: React.FC = () => (
  <Shot3D
    exposure={1.15}
    filter="contrast(1.05) saturate(1.05)"
    camera={(t, wide) => {
      const x0 = -14 + t * 1.15; // follow the walkers
      const x = x0 + lerp(2.5, -1, ease(t / 9));
      // close enough to read the three figures, low on the slope so they stand against the sky
      const gy = crest(x0 - 1.5, -70);
      return { pos: [x, crest(x, -54) + 2.6, -54], look: [x0 - 1.5, gy + (wide ? 1.6 : 3.2), -70] };
    }}
    scene={(t) => {
      const x0 = -14 + t * 1.15; // the walkers' pace
      const y = (x: number) => crest(x, -70);
      return (
        <>
          <Sky top="#1c2452" horizon="#f2894a" bottom="#2a1a20" glowDir={[0.25, 0.02, -1]} glowColor="#ff9c55" glowSize={0.92} stars={0.25} twinkleTime={t} />
          <fog attach="fog" args={["#7a4a52", 300, 1600]} />
          <Terrain size={3000} seg={120} height={farHills} position={[0, -30, -2100]} color={() => [0.16, 0.11, 0.16]} />
          <Terrain size={600} seg={180} height={crest} color={(h) => [0.05 + 0.002 * h, 0.04, 0.05]} />
          {/* Joseph leads with a staff and a lantern, the donkey, Mary walking beside it */}
          <group position={[x0, y(x0), -70]} rotation={[0, 0, 0]}>
            <Person t={t} walk={1} staff scale={1.15} />
            <group position={[0.35, 1.15, 0.15]}>
              <Lantern t={t} power={18} halo={1.3} />
            </group>
          </group>
          <group position={[x0 - 2.3, y(x0 - 2.3), -70]}>
            <Donkey t={t} walk={1} />
          </group>
          <group position={[x0 - 3.7, y(x0 - 3.7), -69.6]}>
            <Person t={t} walk={1} veil scale={0.95} seed={1.3} />
          </group>
          <hemisphereLight args={["#ff9a6a", "#1a1020", 0.6]} />
          <directionalLight position={[60, 8, -300]} intensity={1.4} color="#ffae7a" />
        </>
      );
    }}
  />
);

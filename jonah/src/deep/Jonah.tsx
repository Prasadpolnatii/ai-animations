import React, { useMemo } from "react";
import * as THREE from "three";

// Jonah sinking: a robed figure (head, torso, robe, arms, legs), seen mostly in silhouette against
// the light above. Arms reach up and flail; the body tumbles slowly as he sinks.

export const Jonah: React.FC<{ time: number; position: THREE.Vector3; tumble: number }> = ({ time, position, tumble }) => {
  const mats = useMemo(
    () => ({
      skin: new THREE.MeshStandardMaterial({ color: "#6b4a36", roughness: 0.7 }),
      robe: new THREE.MeshStandardMaterial({ color: "#3b4250", roughness: 0.95, side: THREE.DoubleSide }),
      hair: new THREE.MeshStandardMaterial({ color: "#1a120c", roughness: 0.9 }),
    }),
    [],
  );
  const flail = (k: number) => Math.sin(time * 2.6 + k) * 0.5;
  return (
    <group position={position} rotation={[0.35 * Math.sin(tumble * 0.7), tumble * 0.4, 0.5 * Math.sin(tumble) - 0.2]}>
      {/* head and hair */}
      <mesh material={mats.skin} position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.12, 16, 12]} />
      </mesh>
      <mesh material={mats.hair} position={[-0.02, 0.76, 0]} scale={[1.05, 0.95, 1.05]}>
        <sphereGeometry args={[0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
      </mesh>
      {/* torso and robe, billowing a little in the water */}
      <mesh material={mats.robe} position={[0, 0.35, 0]}>
        <capsuleGeometry args={[0.17, 0.42, 6, 12]} />
      </mesh>
      <mesh material={mats.robe} position={[0, -0.25, 0]} scale={[1 + 0.12 * Math.sin(time * 3), 1, 1 + 0.12 * Math.cos(time * 2.7)]}>
        <coneGeometry args={[0.3, 1.05, 14, 1, true]} />
      </mesh>
      {/* arms, reaching up */}
      {[1, -1].map((side) => (
        <group key={side} position={[0, 0.55, side * 0.2]} rotation={[side * (1.9 + flail(side)), 0, 0.5 * flail(side * 2)]}>
          <mesh material={mats.robe} position={[0, -0.3, 0]}>
            <capsuleGeometry args={[0.06, 0.5, 4, 8]} />
          </mesh>
          <mesh material={mats.skin} position={[0, -0.62, 0]}>
            <sphereGeometry args={[0.06, 10, 8]} />
          </mesh>
        </group>
      ))}
      {/* legs, kicking */}
      {[1, -1].map((side) => (
        <group key={side} position={[0, -0.7, side * 0.1]} rotation={[side * 0.15, 0, 0.4 * Math.sin(time * 3.2 + side)]}>
          <mesh material={mats.skin} position={[0, -0.35, 0]}>
            <capsuleGeometry args={[0.06, 0.55, 4, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

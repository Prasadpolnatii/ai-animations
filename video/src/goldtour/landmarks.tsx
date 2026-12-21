// Golden miniature landmarks, modelled from primitives in "medallion units" (the medallion has radius 1; the group is
// scaled up and set on the real map position). Ivory stone, polished gold, warm emissive lights.
import React, {useMemo} from 'react';
import * as THREE from 'three';

export const MAT = {
	gold: new THREE.MeshStandardMaterial({color: '#d9a64c', metalness: 1, roughness: 0.26}),
	paleGold: new THREE.MeshStandardMaterial({color: '#f3d48e', metalness: 1, roughness: 0.18}),
	darkGold: new THREE.MeshStandardMaterial({color: '#9c7130', metalness: 1, roughness: 0.4}),
	ivory: new THREE.MeshStandardMaterial({color: '#efe5d0', metalness: 0.05, roughness: 0.55}),
	stone: new THREE.MeshStandardMaterial({color: '#d9c7a4', metalness: 0.08, roughness: 0.7}),
	chalk: new THREE.MeshStandardMaterial({color: '#f6f2ea', metalness: 0, roughness: 0.92}),
	door: new THREE.MeshStandardMaterial({color: '#1e1408', metalness: 0.2, roughness: 0.6}),
	lamp: new THREE.MeshStandardMaterial({color: '#fff1c4', emissive: '#ffcf70', emissiveIntensity: 1.6}),
	earth: new THREE.MeshStandardMaterial({color: '#b38a4f', metalness: 0.6, roughness: 0.55}),
	olive: new THREE.MeshStandardMaterial({color: '#b7a45a', metalness: 0.7, roughness: 0.4}),
};

const Box: React.FC<{p: [number, number, number]; s: [number, number, number]; m: THREE.Material; r?: number}> = ({p, s, m, r = 0}) => (
	<mesh position={p} rotation={[0, r, 0]} material={m}>
		<boxGeometry args={s} />
	</mesh>
);

/** A gabled roof (triangular prism) of length L along x, width W, height H, ridge along x. */
const Gable: React.FC<{p: [number, number, number]; L: number; W: number; H: number; m: THREE.Material; r?: number}> = ({p, L, W, H, m, r = 0}) => {
	const geo = useMemo(() => {
		const s = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, H)]);
		const g = new THREE.ExtrudeGeometry(s, {depth: L, bevelEnabled: false});
		g.translate(0, 0, -L / 2);
		g.rotateY(Math.PI / 2);
		return g;
	}, [L, W, H]);
	return <mesh geometry={geo} material={m} position={p} rotation={[0, r, 0]} />;
};

const Tree: React.FC<{p: [number, number, number]; h?: number; kind?: 'palm' | 'cypress' | 'olive'}> = ({p, h = 0.12, kind = 'cypress'}) => (
	<group position={p}>
		<mesh position={[0, h * 0.25, 0]} material={MAT.darkGold}>
			<cylinderGeometry args={[h * 0.04, h * 0.05, h * 0.5, 6]} />
		</mesh>
		{kind === 'cypress' ? (
			<mesh position={[0, h * 0.7, 0]} material={MAT.gold}>
				<coneGeometry args={[h * 0.16, h * 0.9, 8]} />
			</mesh>
		) : kind === 'olive' ? (
			<mesh position={[0, h * 0.62, 0]} scale={[1, 0.7, 1]} material={MAT.olive}>
				<icosahedronGeometry args={[h * 0.32, 0]} />
			</mesh>
		) : (
			<group position={[0, h * 0.55, 0]}>
				{[0, 1, 2, 3, 4, 5].map((i) => (
					<mesh key={i} rotation={[0.9, (i * Math.PI) / 3, 0]} position={[0, 0.02, 0]} material={MAT.gold}>
						<coneGeometry args={[h * 0.06, h * 0.5, 4]} />
					</mesh>
				))}
			</group>
		)}
	</group>
);

/** The ornate round gold base: stepped disc, engraved rings, rim beads, rim lights and a ring of little trees. */
export const Medallion: React.FC<{trees?: 'palm' | 'cypress' | 'olive'}> = ({trees = 'cypress'}) => (
	<group>
		<mesh position={[0, -0.06, 0]} material={MAT.darkGold}>
			<cylinderGeometry args={[1.06, 1.1, 0.08, 128]} />
		</mesh>
		<mesh position={[0, -0.005, 0]} material={MAT.gold}>
			<cylinderGeometry args={[1.0, 1.04, 0.05, 128]} />
		</mesh>
		{[0.97, 0.86, 0.6].map((r, i) => (
			<mesh key={r} position={[0, 0.022, 0]} rotation={[Math.PI / 2, 0, 0]} material={i === 1 ? MAT.darkGold : MAT.paleGold}>
				<torusGeometry args={[r, 0.008, 8, 160]} />
			</mesh>
		))}
		{/* engraved radial spokes between the rings */}
		{Array.from({length: 48}, (_, i) => {
			const a = (i / 48) * Math.PI * 2;
			return (
				<mesh key={`s${i}`} position={[Math.cos(a) * 0.73, 0.022, Math.sin(a) * 0.73]} rotation={[0, -a, 0]} material={i % 2 ? MAT.darkGold : MAT.paleGold}>
					<boxGeometry args={[0.24, 0.006, 0.006]} />
				</mesh>
			);
		})}
		{[0.92, 0.78, 0.66].map((r) => (
			<mesh key={`r${r}`} position={[0, 0.021, 0]} rotation={[Math.PI / 2, 0, 0]} material={MAT.darkGold}>
				<torusGeometry args={[r, 0.004, 6, 160]} />
			</mesh>
		))}
		{Array.from({length: 72}, (_, i) => {
			const a = (i / 72) * Math.PI * 2;
			return (
				<mesh key={i} position={[Math.cos(a) * 1.08, -0.02, Math.sin(a) * 1.08]} material={i % 6 === 0 ? MAT.lamp : MAT.paleGold}>
					<sphereGeometry args={[i % 6 === 0 ? 0.016 : 0.011, 8, 6]} />
				</mesh>
			);
		})}
		{Array.from({length: 16}, (_, i) => {
			const a = (i / 16) * Math.PI * 2 + 0.1;
			return <Tree key={i} p={[Math.cos(a) * 0.92, 0.02, Math.sin(a) * 0.92]} h={0.11} kind={trees} />;
		})}
	</group>
);

/** Church of the Nativity: basilica nave (east-west), trefoil east end, fortress-like west front with the tiny Door
 * of Humility, the bell tower beside it, and Manger Square's Christmas tree in front (west = -x). */
export const NativityModel: React.FC = () => (
	<group>
		{/* Manger Square paving */}
		<mesh position={[-0.6, 0.026, 0]} material={MAT.stone}>
			<boxGeometry args={[0.5, 0.01, 0.75]} />
		</mesh>
		{/* nave + aisles */}
		<Box p={[0.08, 0.13, 0]} s={[0.78, 0.22, 0.42]} m={MAT.ivory} />
		<Gable p={[0.08, 0.24, 0]} L={0.78} W={0.3} H={0.11} m={MAT.gold} />
		<Box p={[0.08, 0.1, 0.18]} s={[0.78, 0.14, 0.1]} m={MAT.stone} />
		<Box p={[0.08, 0.1, -0.18]} s={[0.78, 0.14, 0.1]} m={MAT.stone} />
		{/* clerestory windows */}
		{Array.from({length: 7}, (_, i) => (
			<Box key={i} p={[-0.22 + i * 0.09, 0.2, 0.152]} s={[0.025, 0.04, 0.01]} m={MAT.lamp} />
		))}
		{/* transept and trefoil apses at the east end */}
		<Box p={[0.5, 0.13, 0]} s={[0.2, 0.22, 0.66]} m={MAT.ivory} />
		<Gable p={[0.5, 0.24, 0]} L={0.66} W={0.2} H={0.09} m={MAT.gold} r={Math.PI / 2} />
		{(
			[
				[0.6, 0, 0],
				[0.5, 0, 0.33],
				[0.5, 0, -0.33],
			] as [number, number, number][]
		).map((p, i) => (
			<mesh key={i} position={[p[0], 0.12, p[2]]} rotation={[0, [Math.PI / 2, 0, Math.PI][i], 0]} material={MAT.ivory}>
				<cylinderGeometry args={[0.09, 0.09, 0.2, 24, 1, false, 0, Math.PI]} />
			</mesh>
		))}
		{/* west front (narthex) with the Door of Humility */}
		<Box p={[-0.35, 0.15, 0]} s={[0.1, 0.28, 0.46]} m={MAT.stone} />
		<Box p={[-0.401, 0.05, 0]} s={[0.01, 0.06, 0.035]} m={MAT.door} />
		<Box p={[-0.403, 0.09, 0]} s={[0.008, 0.012, 0.07]} m={MAT.paleGold} />
		{/* bell tower (north side) */}
		<Box p={[-0.2, 0.25, -0.3]} s={[0.13, 0.48, 0.13]} m={MAT.ivory} />
		<mesh position={[-0.2, 0.54, -0.3]} rotation={[0, Math.PI / 4, 0]} material={MAT.gold}>
			<coneGeometry args={[0.11, 0.12, 4]} />
		</mesh>
		<Box p={[-0.2, 0.64, -0.3]} s={[0.01, 0.08, 0.01]} m={MAT.paleGold} />
		<Box p={[-0.2, 0.655, -0.3]} s={[0.045, 0.01, 0.01]} m={MAT.paleGold} />
		<Box p={[-0.2, 0.4, -0.236]} s={[0.04, 0.06, 0.005]} m={MAT.lamp} />
		{/* Manger Square Christmas tree + star */}
		<group position={[-0.62, 0.03, 0.34]}>
			{[0, 1, 2, 3].map((i) => (
				<mesh key={i} position={[0, 0.08 + i * 0.07, 0]} material={MAT.gold}>
					<coneGeometry args={[0.1 - i * 0.022, 0.14, 12]} />
				</mesh>
			))}
			{Array.from({length: 18}, (_, i) => {
				const a = i * 1.7;
				const y = 0.04 + (i / 18) * 0.24;
				const r = 0.09 * (1 - y / 0.34);
				return (
					<mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} material={MAT.lamp}>
						<sphereGeometry args={[0.009, 6, 4]} />
					</mesh>
				);
			})}
			<mesh position={[0, 0.36, 0]} material={MAT.lamp}>
				<octahedronGeometry args={[0.03, 0]} />
			</mesh>
		</group>
	</group>
);

/** Rachel's Tomb: the small white domed tomb on the road into Bethlehem, with cypresses. */
export const RachelModel: React.FC = () => (
	<group>
		<Box p={[0, 0.17, 0]} s={[0.38, 0.32, 0.38]} m={MAT.ivory} />
		<mesh position={[0, 0.35, 0]} material={MAT.ivory}>
			<cylinderGeometry args={[0.16, 0.17, 0.06, 32]} />
		</mesh>
		<mesh position={[0, 0.38, 0]} material={MAT.gold}>
			<sphereGeometry args={[0.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
		</mesh>
		<Box p={[-0.27, 0.11, 0]} s={[0.18, 0.2, 0.3]} m={MAT.stone} />
		<Box p={[-0.361, 0.07, 0]} s={[0.01, 0.1, 0.06]} m={MAT.door} />
		<Box p={[0.191, 0.22, 0]} s={[0.01, 0.06, 0.04]} m={MAT.lamp} />
		{[
			[0.3, 0.3],
			[0.35, -0.25],
			[-0.3, 0.35],
			[-0.1, -0.4],
		].map(([x, z], i) => (
			<Tree key={i} p={[x, 0.03, z]} h={0.42} kind="cypress" />
		))}
	</group>
);

/** The Milk Grotto: a small chapel front set into soft white chalk rock. */
export const MilkModel: React.FC = () => (
	<group>
		<mesh position={[0.08, 0.14, 0]} scale={[0.5, 0.26, 0.44]} material={MAT.chalk}>
			<icosahedronGeometry args={[1, 2]} />
		</mesh>
		<Box p={[-0.34, 0.15, 0]} s={[0.08, 0.26, 0.3]} m={MAT.ivory} />
		<mesh position={[-0.385, 0.12, 0]} rotation={[0, Math.PI / 2, 0]} material={MAT.paleGold}>
			<torusGeometry args={[0.06, 0.008, 8, 24, Math.PI]} />
		</mesh>
		<Box p={[-0.381, 0.08, 0]} s={[0.006, 0.1, 0.1]} m={MAT.door} />
		<Box p={[-0.34, 0.34, 0]} s={[0.012, 0.1, 0.012]} m={MAT.paleGold} />
		<Box p={[-0.34, 0.36, 0]} s={[0.012, 0.012, 0.05]} m={MAT.paleGold} />
	</group>
);

/** Shepherds' Field (Beit Sahour): olive hill, a cave, the tent-shaped Chapel of the Angels, sheep. */
export const ShepherdsModel: React.FC = () => (
	<group>
		<mesh position={[0, 0.06, 0]} material={MAT.earth}>
			<cylinderGeometry args={[0.55, 0.85, 0.1, 64]} />
		</mesh>
		<mesh position={[0, 0.16, 0]} material={MAT.ivory}>
			<cylinderGeometry args={[0.16, 0.17, 0.12, 10]} />
		</mesh>
		<mesh position={[0, 0.32, 0]} material={MAT.gold}>
			<coneGeometry args={[0.2, 0.22, 10]} />
		</mesh>
		<Box p={[0, 0.48, 0]} s={[0.01, 0.08, 0.01]} m={MAT.paleGold} />
		<Box p={[0, 0.49, 0]} s={[0.04, 0.01, 0.01]} m={MAT.paleGold} />
		<mesh position={[0.45, 0.1, 0.3]} rotation={[0, -0.6, 0]} material={MAT.door}>
			<torusGeometry args={[0.07, 0.03, 8, 20, Math.PI]} />
		</mesh>
		{Array.from({length: 9}, (_, i) => {
			const a = i * 0.7 + 0.4;
			return <Tree key={i} p={[Math.cos(a) * 0.5, 0.1, Math.sin(a) * 0.5]} h={0.2} kind="olive" />;
		})}
		{Array.from({length: 7}, (_, i) => (
			<mesh key={i} position={[-0.35 + (i % 4) * 0.07, 0.13, 0.35 + Math.floor(i / 4) * 0.06]} material={MAT.chalk}>
				<sphereGeometry args={[0.025, 10, 8]} />
			</mesh>
		))}
	</group>
);

/** Herodium: the truncated-cone hill with King Herod's round summit fortress, three half-towers and the big east
 * tower. */
export const HerodiumModel: React.FC = () => (
	<group>
		<mesh position={[0, 0.24, 0]} material={MAT.earth}>
			<cylinderGeometry args={[0.42, 0.9, 0.46, 64]} />
		</mesh>
		<mesh position={[0, 0.53, 0]} material={MAT.stone}>
			<cylinderGeometry args={[0.36, 0.36, 0.12, 64, 1, true]} />
		</mesh>
		<mesh position={[0, 0.53, 0]} material={MAT.stone}>
			<cylinderGeometry args={[0.3, 0.3, 0.12, 64, 1, true]} />
		</mesh>
		<mesh position={[0, 0.475, 0]} material={MAT.darkGold}>
			<cylinderGeometry args={[0.3, 0.3, 0.01, 64]} />
		</mesh>
		{/* east tower (round, tallest) + three semicircular towers */}
		<mesh position={[0.38, 0.58, 0]} material={MAT.ivory}>
			<cylinderGeometry args={[0.1, 0.1, 0.24, 32]} />
		</mesh>
		<mesh position={[0.38, 0.71, 0]} material={MAT.gold}>
			<cylinderGeometry args={[0.105, 0.105, 0.02, 32]} />
		</mesh>
		{[Math.PI / 2, Math.PI, -Math.PI / 2].map((a, i) => (
			<mesh key={i} position={[Math.cos(a) * 0.37, 0.55, Math.sin(a) * 0.37]} material={MAT.ivory}>
				<cylinderGeometry args={[0.06, 0.06, 0.16, 20]} />
			</mesh>
		))}
		<Box p={[-0.1, 0.5, 0]} s={[0.22, 0.05, 0.3]} m={MAT.ivory} />
		{Array.from({length: 10}, (_, i) => {
			const a = (i / 10) * Math.PI * 2;
			return (
				<mesh key={i} position={[Math.cos(a) * 0.36, 0.6, Math.sin(a) * 0.36]} material={MAT.lamp}>
					<sphereGeometry args={[0.012, 6, 4]} />
				</mesh>
			);
		})}
	</group>
);

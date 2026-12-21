import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

const Env: React.FC = () => {
	const {gl, scene} = useThree();
	useMemo(() => {
		const pm = new THREE.PMREMGenerator(gl);
		scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
	}, [gl, scene]);
	return null;
};

export const Test3D: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#050b1a'}}>
			<ThreeCanvas width={1080} height={1920} camera={{fov: 35, position: [0, 6, 12]}} onCreated={({camera}) => camera.lookAt(0, 0, 0)}>
				<Env />
				<directionalLight position={[4, 8, 5]} intensity={2.5} color="#ffd9a0" />
				<group rotation={[0, f * 0.01, 0]}>
					<mesh position={[0, -0.25, 0]}>
						<cylinderGeometry args={[3, 3.2, 0.5, 96]} />
						<meshStandardMaterial color="#d4a24c" metalness={1} roughness={0.28} />
					</mesh>
					<mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
						<torusGeometry args={[2.7, 0.06, 16, 128]} />
						<meshStandardMaterial color="#f2d08a" metalness={1} roughness={0.2} />
					</mesh>
					<mesh position={[0, 1, 0]}>
						<boxGeometry args={[2.2, 2, 1.4]} />
						<meshStandardMaterial color="#efe6d2" roughness={0.6} />
					</mesh>
				</group>
			</ThreeCanvas>
		</AbsoluteFill>
	);
};

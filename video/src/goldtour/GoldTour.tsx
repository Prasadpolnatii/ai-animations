import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {buildingsGeometry, CityData, ribbons, routeSampler} from './city';
import {HerodiumModel, Medallion, MilkModel, NativityModel, RachelModel, ShepherdsModel} from './landmarks';
import {serif, sans} from '../lib/fonts';
import raw from './bethlehem3d.json';

// "Bethlehem in gold": a golden miniature tour on Bethlehem's real street map (OpenStreetMap, © OpenStreetMap
// contributors). Real streets and buildings, real street routes between the stops, procedural 3D landmarks.
const DATA = raw as unknown as CityData;
const S = DATA.stops;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.65, 0, 0.35, 1);
export const GOLD_TOUR_FRAMES = 2250;

type V3 = [number, number, number];
type Stop = {key: string; at: [number, number]; r: number; model: React.FC; trees: 'palm' | 'cypress' | 'olive'; f: number};
const STOPS: Stop[] = [
	{key: 'rachel', at: S.rachel, r: 60, model: RachelModel, trees: 'cypress', f: 150},
	{key: 'nativity', at: [(S.nativity[0] + S.manger[0]) / 2 + 12, S.nativity[1]], r: 80, model: NativityModel, trees: 'palm', f: 560},
	{key: 'milk', at: S.milk, r: 52, model: MilkModel, trees: 'olive', f: 975},
	{key: 'shepherds', at: S.shepherds, r: 75, model: ShepherdsModel, trees: 'olive', f: 1335},
	{key: 'herodium', at: S.herodium, r: 150, model: HerodiumModel, trees: 'cypress', f: 1785},
];
const stop = (k: string) => STOPS.find((s) => s.key === k)!;
const LIFT = 4; // medallions float a little above the street level

// routes: Rachel->Manger, Manger->Nativity (+) Nativity->Milk, Milk->Shepherds, Shepherds->Herodium
const R = DATA.routes;
const ROUTES = [
	{s: routeSampler(R[0]), f0: 330, f1: 540},
	{s: routeSampler([...R[1], ...R[2].slice(2)]), f0: 880, f1: 960},
	{s: routeSampler(R[3]), f0: 1120, f1: 1320},
	{s: routeSampler(R[4]), f0: 1540, f1: 1770},
];

// ---------- camera ----------
type Cam = {pos: V3; tgt: V3};
type Shot = {f0: number; f1: number; at: (f: number) => Cam};
const v3 = (x: number, y: number, z: number): V3 => [x, y, z];
const orbit = (c: [number, number], r: number, h: number, a0: number, a1: number, f0: number, f1: number, ty = -0.25 * r): Shot => ({
	f0,
	f1,
	at: (f) => {
		const a = a0 + (a1 - a0) * interpolate(f, [f0, f1], [0, 1], K);
		return {pos: v3(c[0] + Math.cos(a) * r, h, c[1] + Math.sin(a) * r), tgt: v3(c[0], ty, c[1])};
	},
});
const follow = (i: number, back: number, h: number): Shot => {
	const {s, f0, f1} = ROUTES[i];
	return {
		f0: f0 - 10,
		f1: f1 + 10,
		at: (f) => {
			const t = ease(interpolate(f, [f0, f1], [0, 1], K));
			const p = s.at(t);
			const ahead = s.at(Math.min(1, t + 0.06));
			const dir = new THREE.Vector2().subVectors(ahead, p).normalize();
			return {pos: v3(p.x - dir.x * back, h, p.y - dir.y * back), tgt: v3(ahead.x, 0, ahead.y)};
		},
	};
};
const fly = (a: Cam, b: Cam, f0: number, f1: number): Shot => ({
	f0,
	f1,
	at: (f) => {
		const t = ease(interpolate(f, [f0, f1], [0, 1], K));
		const l = (x: V3, y: V3): V3 => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
		return {pos: l(a.pos, b.pos), tgt: l(a.tgt, b.tgt)};
	},
});
const N = stop('nativity').at;
const SHOTS: Shot[] = [
	fly({pos: [-1500, 2600, 2600], tgt: [0, 0, -300]}, {pos: [-900, 1500, 1700], tgt: [-250, 0, -600]}, 0, 140),
	orbit(stop('rachel').at, 230, 150, Math.PI * 0.55, Math.PI * 1.05, 150, 330),
	follow(0, 520, 420),
	orbit(N, 300, 180, Math.PI * 0.6, Math.PI * 1.05, 545, 760),
	fly({pos: [N[0] - 300, 90, N[1] + 40], tgt: [N[0] - 40, 18, N[1]]}, {pos: [N[0] - 190, 45, N[1] + 20], tgt: [N[0] - 30, 12, N[1]]}, 760, 870),
	follow(1, 300, 260),
	orbit(stop('milk').at, 190, 120, Math.PI * 0.9, Math.PI * 1.35, 965, 1115),
	follow(2, 520, 420),
	orbit(stop('shepherds').at, 280, 170, Math.PI * 0.3, Math.PI * 0.85, 1325, 1535),
	follow(3, 900, 760),
	orbit(stop('herodium').at, 560, 330, Math.PI * 0.1, Math.PI * 0.6, 1775, 1985, -60),
	fly({pos: [S.herodium[0] + 400, 420, S.herodium[1] + 500], tgt: [S.herodium[0], 60, S.herodium[1]]}, {pos: [3200, 5200, 4200], tgt: [600, 0, 1800]}, 1985, 2250),
];
const BLEND = 24;
const camAt = (f: number): Cam => {
	let i = 0;
	while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].f0) i++;
	const cur = SHOTS[i].at(Math.min(f, SHOTS[i].f1));
	if (i === 0 || f - SHOTS[i].f0 >= BLEND) return cur;
	const prev = SHOTS[i - 1].at(Math.min(f, SHOTS[i - 1].f1));
	const t = ease((f - SHOTS[i].f0) / BLEND);
	const l = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
	return {pos: l(prev.pos, cur.pos), tgt: l(prev.tgt, cur.tgt)};
};

// ---------- scene pieces ----------
const Env: React.FC = () => {
	const {gl, scene} = useThree();
	useMemo(() => {
		const pm = new THREE.PMREMGenerator(gl);
		scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
		scene.environmentIntensity = 0.32;
		scene.background = new THREE.Color('#030812');
		scene.fog = new THREE.FogExp2('#040a16', 0.00009);
	}, [gl, scene]);
	return null;
};

const Bloom: React.FC = () => {
	const {gl, scene, camera, size} = useThree();
	const composer = useMemo(() => {
		const c = new EffectComposer(gl);
		c.addPass(new RenderPass(scene, camera));
		c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.7, 0.45, 0.86));
		c.addPass(new OutputPass());
		return c;
	}, [gl, scene, camera, size]);
	useFrame(() => composer.render(), 1);
	return null;
};

const CameraRig: React.FC<{cam: Cam}> = ({cam}) => {
	const {camera} = useThree();
	camera.position.set(...cam.pos);
	camera.lookAt(...cam.tgt);
	camera.updateMatrixWorld();
	return null;
};

const CITY_CACHE: {geo?: {roads: THREE.BufferGeometry[]; bld: THREE.BufferGeometry; lights: THREE.BufferGeometry}} = {};
const cityGeo = () => {
	if (CITY_CACHE.geo) return CITY_CACHE.geo;
	const byClass = [0, 1, 2, 3].map((c) => DATA.roads.filter((r) => r[0] === c).map((r) => r.slice(1)));
	const widths = [11, 7, 2.8, 1.6];
	const roads = byClass.map((l, c) => ribbons(l, widths[c], 0.3 + (3 - c) * 0.15));
	const clear = (b: number[]) => STOPS.every((s) => Math.hypot(b[1] - s.at[0], b[2] - s.at[1]) > s.r * 1.12 + 8);
	const bld = buildingsGeometry(DATA.buildings.filter(clear));
	// warm window lights scattered over the rooftops
	const lp: number[] = [];
	let seed = 7;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	for (const b of DATA.buildings.filter(clear)) if (rnd() < 0.55) lp.push(b[1] + (rnd() - 0.5) * 6, b[0] + 0.6, b[2] + (rnd() - 0.5) * 6);
	const lights = new THREE.BufferGeometry();
	lights.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
	CITY_CACHE.geo = {roads, bld, lights};
	return CITY_CACHE.geo;
};
const ROAD_MATS = [
	new THREE.MeshBasicMaterial({color: '#f0bd62', side: THREE.DoubleSide}),
	new THREE.MeshBasicMaterial({color: '#a8874c', side: THREE.DoubleSide}),
	new THREE.MeshBasicMaterial({color: '#28477a', side: THREE.DoubleSide}),
	new THREE.MeshBasicMaterial({color: '#1d355e', side: THREE.DoubleSide}),
];
const BLD_MAT = new THREE.MeshStandardMaterial({color: '#0f1d3a', roughness: 0.9, metalness: 0.1, emissive: '#06102a', emissiveIntensity: 0.5});
const LIGHT_MAT = new THREE.PointsMaterial({color: '#ffc874', size: 3.2, sizeAttenuation: true, transparent: true, opacity: 0.9});
const ROUTE_MAT = new THREE.MeshBasicMaterial({color: '#ffe7b0', side: THREE.DoubleSide});
const HEAD_MAT = new THREE.MeshBasicMaterial({color: '#ffffff'});

const City: React.FC = () => {
	const {roads, bld, lights} = cityGeo();
	return (
		<group>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[1000, -0.2, 2000]}>
				<planeGeometry args={[30000, 30000]} />
				<meshBasicMaterial color="#050c1c" />
			</mesh>
			{roads.map((g, i) => (
				<mesh key={i} geometry={g} material={ROAD_MATS[i]} />
			))}
			<mesh geometry={bld} material={BLD_MAT} />
			<points geometry={lights} material={LIGHT_MAT} />
		</group>
	);
};

const RouteTrail: React.FC<{frame: number}> = ({frame}) => {
	const parts = ROUTES.map((r) => {
		const t = ease(interpolate(frame, [r.f0, r.f1], [0, 1], K));
		return {t, line: t > 0 ? r.s.upTo(t) : [], head: r.s.at(t), live: frame >= r.f0 && frame <= r.f1 + 6};
	});
	const geo = useMemo(() => ribbons(parts.map((p) => p.line).filter((l) => l.length >= 4), 9, 1.4), [parts.map((p) => p.t.toFixed(4)).join()]); // eslint-disable-line react-hooks/exhaustive-deps
	return (
		<group>
			<mesh geometry={geo} material={ROUTE_MAT} />
			{parts
				.filter((p) => p.live && p.t > 0 && p.t < 1)
				.map((p, i) => (
					<group key={i} position={[p.head.x, 6, p.head.y]}>
						<mesh material={HEAD_MAT}>
							<sphereGeometry args={[11, 16, 12]} />
						</mesh>
						<pointLight color="#ffd27a" intensity={9000} distance={700} decay={2} />
					</group>
				))}
		</group>
	);
};

const Landmark: React.FC<{s: Stop; frame: number}> = ({s, frame}) => {
	const grow = interpolate(frame, [s.f - 40, s.f], [0, 1], {...K, easing: Easing.out(Easing.back(1.4))});
	if (grow <= 0) return null;
	const M = s.model;
	return (
		<group position={[s.at[0], LIFT, s.at[1]]} scale={[s.r * grow, s.r * grow, s.r * grow]}>
			<Medallion trees={s.trees} />
			<M />
			<pointLight position={[0.4, 1.2, 0.8]} color="#ffdca0" intensity={0.12 * s.r * s.r} distance={s.r * 5} decay={2} />
		</group>
	);
};

// ---------- title cards ----------
const CARDS: {f0: number; f1: number; title: string; sub: string; tag?: string}[] = [
	{f0: 20, f1: 140, title: 'BETHLEHEM', sub: 'CITY OF DAVID', tag: 'The Christmas story, street by street'},
	{f0: 180, f1: 330, title: "RACHEL'S TOMB", sub: 'ON THE ROAD INTO BETHLEHEM', tag: 'SCRIPTURE · Genesis 35:19-20'},
	{f0: 575, f1: 760, title: 'CHURCH OF THE NATIVITY', sub: 'MANGER SQUARE', tag: 'TRADITION · the birthplace, built 4th century'},
	{f0: 775, f1: 875, title: 'DOOR OF HUMILITY', sub: 'BOW LOW TO ENTER', tag: 'about 1.2 metres high'},
	{f0: 985, f1: 1115, title: 'MILK GROTTO', sub: 'WHITE CHALK CHAPEL', tag: 'TRADITION'},
	{f0: 1345, f1: 1535, title: "SHEPHERDS' FIELD", sub: 'BEIT SAHOUR', tag: 'SCRIPTURE · Luke 2:8-14'},
	{f0: 1795, f1: 1985, title: 'HERODIUM', sub: "KING HEROD'S FORTRESS", tag: 'SCRIPTURE · Matthew 2:16'},
	{f0: 2050, f1: 2250, title: 'BETHLEHEM', sub: '“THOUGH YOU ARE SMALL”', tag: 'SCRIPTURE · Micah 5:2'},
];
const Card: React.FC<{frame: number; c: (typeof CARDS)[number]}> = ({frame, c}) => {
	if (frame < c.f0 || frame > c.f1) return null;
	const o = Math.min(interpolate(frame, [c.f0, c.f0 + 14], [0, 1], K), interpolate(frame, [c.f1 - 12, c.f1], [1, 0], K));
	const sp = interpolate(frame, [c.f0, c.f0 + 30], [18, 8], {...K, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 1440, textAlign: 'center', opacity: o}}>
			<div style={{fontFamily: serif, fontWeight: 700, fontSize: 74, letterSpacing: sp, color: '#f7e7c1', textShadow: '0 0 30px rgba(255,200,110,.45), 0 4px 18px rgba(0,0,0,.9)'}}>{c.title}</div>
			<div style={{marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18}}>
				<div style={{width: 90, height: 2, background: 'linear-gradient(90deg,transparent,#e8c27a)'}} />
				<div style={{fontFamily: sans, fontWeight: 700, fontSize: 24, letterSpacing: 6, color: '#e8c27a'}}>{c.sub}</div>
				<div style={{width: 90, height: 2, background: 'linear-gradient(90deg,#e8c27a,transparent)'}} />
			</div>
			{c.tag ? <div style={{marginTop: 14, fontFamily: sans, fontWeight: 600, fontSize: 24, letterSpacing: 1.5, color: 'rgba(255,240,210,.82)'}}>{c.tag}</div> : null}
		</div>
	);
};

export const GoldTour: React.FC = () => {
	const frame = useCurrentFrame();
	const cam = camAt(frame);
	return (
		<AbsoluteFill style={{background: '#040a18'}}>
			<ThreeCanvas width={1080} height={1920} camera={{fov: 38, near: 4, far: 30000}} gl={{antialias: true}}>
				<Env />
				<CameraRig cam={cam} />
				<ambientLight intensity={0.12} color="#8fb0ff" />
				<hemisphereLight args={['#8aa6ff', '#0b0804', 0.3]} />
				<directionalLight position={[-800, 1400, 600]} intensity={1.6} color="#ffd9a2" />
				<City />
				<RouteTrail frame={frame} />
				{STOPS.map((s) => (
					<Landmark key={s.key} s={s} frame={frame} />
				))}
				<Bloom />
			</ThreeCanvas>
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(2,4,10,.75))'}} />
			{CARDS.map((c, i) => (
				<Card key={i} frame={frame} c={c} />
			))}
			<div style={{position: 'absolute', right: 30, bottom: 40, fontFamily: sans, fontSize: 18, color: 'rgba(255,255,255,.45)'}}>Map data © OpenStreetMap contributors</div>
		</AbsoluteFill>
	);
};

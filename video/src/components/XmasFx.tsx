// Christmas-around-the-world effects on the globe: real time-zone polygons (Natural Earth 10m, December offsets),
// the International Date Line derived from them, a gold "Christmas wave" that fills the land zone by zone as local
// midnight arrives, and seeded fireworks. Data: src/xmasworld/tz.json + idl.json (tools/tz_build.py).
import React from 'react';
import {Easing, interpolate} from 'remotion';
import {geoArea, geoContains, geoPath, type GeoPermissibleObjects} from 'd3-geo';
import {feature, mesh, neighbors} from 'topojson-client';
import type {Feature, FeatureCollection, Geometry, MultiPolygon} from 'geojson';
import type {GeometryCollection, Topology} from 'topojson-specification';
import world50 from 'world-atlas/countries-50m.json';
import {H, W} from '../lib/camera';
import {GlobeCam, globePoint, projectionFor} from './Globe';
import {sans} from '../lib/fonts';
import tzRaw from '../xmasworld/tz.json';
import idlRaw from '../xmasworld/idl.json';

const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const topo = world50 as unknown as Topology<{countries: GeometryCollection; land: GeometryCollection}>;
const LAND = feature(topo, topo.objects.land) as unknown as FeatureCollection<Geometry>;

// ---------- countries in festive colours: greedy map colouring, so neighbours never share a colour ----------
export const FESTIVE = ['#e63946', '#2ec4b6', '#ffbe0b', '#8338ec', '#3a86ff', '#ff006e', '#06d6a0', '#fb5607'];
const COUNTRY_GEOMS = topo.objects.countries.geometries;
const BORDER_MESH = mesh(topo, topo.objects.countries, (a, b) => a !== b);
const COUNTRY_FEATS = (feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, {name: string}>).features;
const COUNTRY_COLOR: string[] = (() => {
	const nb = neighbors(COUNTRY_GEOMS as never[]);
	const pick: number[] = new Array(COUNTRY_FEATS.length).fill(-1);
	const order = COUNTRY_FEATS.map((_, i) => i).sort((a, b) => nb[b].length - nb[a].length);
	for (const i of order) {
		const used = new Set(nb[i].map((j) => pick[j]));
		const name = COUNTRY_FEATS[i].properties?.name ?? '';
		const start = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % FESTIVE.length, 7);
		let k = 0;
		while (k < FESTIVE.length && used.has((start + k) % FESTIVE.length)) k++;
		pick[i] = (start + k) % FESTIVE.length;
	}
	return pick.map((k) => FESTIVE[k]);
})();

type Zone = Feature<MultiPolygon, {z: number; places: string}>;
// d3-geo reads polygons on the sphere: a ring wound the "wrong" way encloses the rest of the planet. Fix each
// polygon on its own (a zone can mix both windings after simplification).
const fixPolygon = (poly: number[][][]): number[][][] =>
	geoArea({type: 'Polygon', coordinates: poly}) > 2 * Math.PI ? poly.map((r) => [...r].reverse()) : poly;
const ZONES: Zone[] = (tzRaw as {z: number; places: string; coordinates: number[][][][]}[]).map((t) => ({
	type: 'Feature',
	properties: {z: t.z, places: t.places},
	geometry: {type: 'MultiPolygon', coordinates: t.coordinates.map(fixPolygon)},
}));
export const DATE_LINE: Feature<Geometry> = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: idlRaw as number[][]}};

/** Hours after the first Christmas midnight (Kiritimati, UTC+14) when a zone reaches Christmas. */
export const zoneHour = (z: number) => 14 - z;
/** The hour a place reaches Christmas, from its UTC offset. */
export const hourFor = (utcOffset: number) => zoneHour(utcOffset);

const GOLD = '#ffc93c';

/** A zone's path, or '' when its projection blows up (an edge exactly on the globe's rim can make d3 fill the
 * whole visible disk; no real zone covers more than ~45% of it). */
const zonePath = (path: ReturnType<typeof geoPath>, z: Zone, r: number) => {
	const a = path.area(z as GeoPermissibleObjects);
	return a > 0.45 * Math.PI * r * r ? '' : (path(z as GeoPermissibleObjects) ?? '');
};
const ZONE_COLORS = ['#ff5d73', '#ffb347', '#ffe066', '#7be495', '#4fc3f7', '#7c83fd', '#c77dff', '#ff8fab'];

/** All time zones as soft coloured stripes with white borders ("24 time zones"). */
export const TzStripes: React.FC<{cam: GlobeCam; frame: number; start: number; end: number; opacity?: number}> = ({cam, frame, start, end, opacity = 0.42}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 14], [0, 1], K), interpolate(frame, [end - 10, end], [1, 0], K));
	const path = geoPath(projectionFor(cam));
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: o}}>
			{ZONES.map((z, i) => {
				const d = zonePath(path, z, cam.r);
				if (!d) return null;
				const c = ZONE_COLORS[Math.abs(Math.round(z.properties.z * 2)) % ZONE_COLORS.length];
				return <path key={i} d={d} fill={c} fillOpacity={opacity} stroke="white" strokeOpacity={0.55} strokeWidth={1.4} strokeLinejoin="round" />;
			})}
		</svg>
	);
};

/** The International Date Line, drawn on, glowing gold. */
export const DateLine: React.FC<{cam: GlobeCam; frame: number; start: number; dur?: number; end: number; width?: number}> = ({cam, frame, start, dur = 30, end, width = 6}) => {
	if (frame < start || frame > end) return null;
	const draw = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	const o = interpolate(frame, [end - 10, end], [1, 0], K);
	const d = geoPath(projectionFor(cam))(DATE_LINE as GeoPermissibleObjects) ?? '';
	if (!d) return null;
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: o}}>
			<path d={d} fill="none" stroke={GOLD} strokeOpacity={0.35} strokeWidth={width * 4} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinejoin="round" strokeLinecap="round" style={{filter: 'blur(6px)'}} />
			<path d={d} fill="none" stroke="#1a1408" strokeWidth={width + 4} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinejoin="round" strokeLinecap="round" />
			<path d={d} fill="none" stroke={GOLD} strokeWidth={width} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinejoin="round" strokeLinecap="round" />
		</svg>
	);
};

/**
 * The Christmas wave: land turns gold inside every zone that has reached Christmas midnight `hours` after
 * Kiritimati; the zones reaching it in the next hour shimmer as the midnight band.
 */
export const ChristmasWave: React.FC<{cam: GlobeCam; hours: number; opacity?: number; band?: boolean; colorful?: boolean}> = ({cam, hours, opacity = 1, band = true, colorful = false}) => {
	const uid = React.useId().replace(/:/g, '');
	const path = geoPath(projectionFor(cam));
	const reached = ZONES.filter((z) => zoneHour(z.properties.z) <= hours);
	const front = ZONES.filter((z) => {
		const h = zoneHour(z.properties.z);
		return h > hours - 1 && h <= hours + 0.001;
	});
	if (!reached.length || opacity <= 0) return null;
	const clipD = reached.map((z) => zonePath(path, z, cam.r)).join(' ');
	const frontD = front.map((z) => zonePath(path, z, cam.r)).join(' ');
	const land = path(LAND as GeoPermissibleObjects) ?? '';
	const borders = colorful ? (path(BORDER_MESH as GeoPermissibleObjects) ?? '') : '';
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity}}>
			<defs>
				<clipPath id={`cw${uid}`}>
					<path d={clipD} />
				</clipPath>
				<linearGradient id={`gg${uid}`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stopColor="#ffe08a" />
					<stop offset="100%" stopColor="#f0a81c" />
				</linearGradient>
			</defs>
			<g clipPath={`url(#cw${uid})`}>
				{colorful ? (
					<>
						{COUNTRY_FEATS.map((c, i) => {
							const d = path(c as GeoPermissibleObjects);
							return d ? <path key={i} d={d} fill={COUNTRY_COLOR[i]} fillOpacity={0.78} /> : null;
						})}
						{/* highlighted borders: a soft glow, then a crisp white line */}
						<path d={borders} fill="none" stroke="#fff6d8" strokeOpacity={0.55} strokeWidth={6} style={{filter: 'blur(3px)'}} />
						<path d={borders} fill="none" stroke="white" strokeOpacity={0.95} strokeWidth={1.8} strokeLinejoin="round" />
						<path d={land} fill="none" stroke="white" strokeOpacity={0.9} strokeWidth={2.2} />
					</>
				) : (
					<>
						<path d={land} fill={`url(#gg${uid})`} fillOpacity={0.82} />
						<path d={land} fill="none" stroke="#fff3c4" strokeOpacity={0.7} strokeWidth={1.4} />
					</>
				)}
			</g>
			{band && frontD ? (
				<>
					<path d={frontD} fill={GOLD} fillOpacity={0.14} />
					<path d={frontD} fill="none" stroke={GOLD} strokeOpacity={0.45} strokeWidth={10} style={{filter: 'blur(5px)'}} />
					<path d={frontD} fill="none" stroke="#fff6d8" strokeOpacity={0.9} strokeWidth={2} />
				</>
			) : null}
		</svg>
	);
};

// ---------- fireworks ----------
export type Burst = {f: number; x: number; y: number; color?: string; size?: number; n?: number};
const FW_COLORS = ['#ffd23f', '#ff4d6d', '#7be495', '#ffffff', '#4fc3f7', '#ff9f43'];
const rnd = (seed: number) => {
	const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
	return s - Math.floor(s);
};
/** Seeded fireworks: a short launch trail, then a ring of sparks with gravity and fading streaks. */
export const Fireworks: React.FC<{frame: number; bursts: Burst[]}> = ({frame, bursts}) => (
	<svg width={W} height={H} style={{position: 'absolute', inset: 0, mixBlendMode: 'screen'}}>
		{bursts.map((b, bi) => {
			const t = frame - b.f;
			if (t < -10 || t > 46) return null;
			const color = b.color ?? FW_COLORS[bi % FW_COLORS.length];
			const size = b.size ?? 150;
			if (t < 0) {
				// launch trail
				const k = (t + 10) / 10;
				return <line key={bi} x1={b.x} y1={b.y + 260} x2={b.x} y2={b.y + 260 - 260 * k} stroke="#fff6d8" strokeWidth={3} strokeOpacity={0.8} strokeLinecap="round" />;
			}
			const n = b.n ?? 34;
			const e = 1 - Math.pow(1 - Math.min(1, t / 22), 3);
			const fade = interpolate(t, [0, 6, 46], [1, 1, 0], K);
			const g = 0.06 * t * t;
			return (
				<g key={bi} opacity={fade}>
					{t < 5 ? <circle cx={b.x} cy={b.y} r={size * 0.3 * (1 - t / 5)} fill="white" opacity={0.6} /> : null}
					{Array.from({length: n}, (_, i) => {
						const a = (i / n) * Math.PI * 2 + rnd(bi * 97 + i) * 0.2;
						const v = size * (0.75 + 0.35 * rnd(bi * 31 + i));
						const x = b.x + Math.cos(a) * v * e;
						const y = b.y + Math.sin(a) * v * e + g;
						const tx = b.x + Math.cos(a) * v * Math.max(0, e - 0.18);
						const ty = b.y + Math.sin(a) * v * Math.max(0, e - 0.18) + g * 0.8;
						const tw = 0.6 + 0.4 * Math.sin(t * 0.9 + i);
						return (
							<g key={i}>
								<line x1={tx} y1={ty} x2={x} y2={y} stroke={color} strokeWidth={3} strokeOpacity={0.55} strokeLinecap="round" />
								<circle cx={x} cy={y} r={3.2} fill={i % 5 === 0 ? 'white' : color} opacity={tw} />
							</g>
						);
					})}
				</g>
			);
		})}
	</svg>
);

// ---------- 3D country names and city markers that appear as Christmas reaches them ----------
const zoneOf = (ll: [number, number]) => ZONES.find((z) => geoContains(z as GeoPermissibleObjects, ll));
/** Hour after Kiritimati when a point reaches Christmas (from the zone polygon it lies in). */
export const reachHour = (ll: [number, number]) => {
	const z = zoneOf(ll);
	return z ? zoneHour(z.properties.z) : 99;
};
const shade = (hex: string, k: number) => {
	const n = parseInt(hex.slice(1), 16);
	const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
	return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};
const colorOf = (name: string) => {
	const i = COUNTRY_FEATS.findIndex((f) => f.properties?.name === name);
	return i >= 0 ? COUNTRY_COLOR[i] : '#ffbe0b';
};
const K2 = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export type Place = {name: string; country?: string; at: [number, number]; kind: 'country' | 'city'};

/**
 * Country names stand up out of the surface in 3D (tilted into the globe's perspective, extruded in a darker shade
 * of the country's own colour, blended with the map) and city markers pulse, each from the moment Christmas
 * reaches it. Hidden on the far side; they fade near the limb. `hours` (the Christmas clock) drives them.
 */
export const ReachedPlaces: React.FC<{cam: GlobeCam; hours: number; places: (Place & {h: number})[]; frame: number; opacity?: number; scale?: number}> = ({cam, hours, places, frame, opacity = 1, scale = 1}) => {
	if (opacity <= 0) return null;
	return (
		<div style={{position: 'absolute', inset: 0, opacity}}>
			{places.map((pl) => {
				if (hours < pl.h) return null;
				const p = globePoint(cam, pl.at);
				if (!p.visible) return null;
				const age = (hours - pl.h) * 24; // ~ frames since arrival at the race's pace (1 h ≈ 1 s)
				const pop = interpolate(age, [0, 8], [0, 1], {...K2, easing: Easing.out(Easing.back(1.8))});
				const limb = interpolate(p.z, [0.15, 0.45], [0, 1], K2);
				if (pl.kind === 'country') {
					const col = colorOf(pl.country ?? pl.name);
					const size = Math.max(20, Math.min(60, cam.r * 0.058)) * scale;
					const tilt = interpolate(p.z, [0.3, 1], [64, 40], K2);
					const ext = Array.from({length: 6}, (_, i) => `0 ${i + 1}px 0 ${shade(col, 0.45)}`).join(',');
					return (
						<div key={pl.name} style={{position: 'absolute', left: p.x, top: p.y, translate: '-50% -60%', perspective: 700, opacity: limb * Math.min(1, pop * 1.4)}}>
							<div style={{transform: `rotateX(${interpolate(pop, [0, 1], [90, tilt], K2)}deg) scale(${0.6 + 0.4 * pop})`, transformOrigin: '50% 100%', fontFamily: sans, fontWeight: 900, fontSize: size, letterSpacing: 1.5, color: 'white', whiteSpace: 'nowrap', textShadow: `${ext}, 0 8px 14px rgba(0,0,0,.55)`, WebkitTextStroke: `1.5px ${shade(col, 0.55)}`, mixBlendMode: 'normal'}}>
								{pl.name}
							</div>
						</div>
					);
				}
				const ring = (frame % 36) / 36;
				return (
					<div key={pl.name} style={{position: 'absolute', left: p.x, top: p.y, opacity: limb * pop}}>
						<div style={{position: 'absolute', left: 0, top: 0, width: 46, height: 46, translate: '-50% -50%', borderRadius: 23, border: '3px solid #fff6d8', scale: String(0.4 + ring * 1.2), opacity: 1 - ring}} />
						<div style={{position: 'absolute', left: 0, top: 0, width: 14, height: 14, translate: '-50% -50%', borderRadius: 7, background: '#fff6d8', border: '3px solid #1a1408', boxShadow: '0 0 14px rgba(255,236,170,.95)'}} />
						<div style={{position: 'absolute', left: 12, top: -14, padding: '2px 10px', borderRadius: 8, background: 'rgba(10,12,22,.82)', border: '1.5px solid rgba(255,236,170,.7)', fontFamily: sans, fontWeight: 800, fontSize: 22 * scale, color: 'white', whiteSpace: 'nowrap', translate: '0 -100%'}}>
							{pl.name}
						</div>
					</div>
				);
			})}
		</div>
	);
};

import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Easing, interpolate, staticFile, useDelayRender} from 'remotion';
import {geoArea, geoCircle, geoDistance, geoInterpolate, geoOrthographic, geoPath, type GeoPermissibleObjects} from 'd3-geo';
import {feature, mesh} from 'topojson-client';
import type {Feature, FeatureCollection, Geometry} from 'geojson';
import type {GeometryCollection, Topology} from 'topojson-specification';
import world50 from 'world-atlas/countries-50m.json';
import {H, W} from '../lib/camera';
import {sans} from '../lib/fonts';

/**
 * A 3D satellite globe (orthographic), as in the reference "only 5 countries" reel: the graded NASA mosaics
 * (public/world.jpg, sharper public/region.jpg where it covers) sampled per pixel onto a sphere, limb shading, an
 * atmosphere glow, faint country borders, and country highlights whose glowing border draws on before they fill.
 * Camera: GlobeCam = the point under the centre of the globe (lon/lat) and its radius in px (zoom).
 */
export type GlobeCam = {lon: number; lat: number; r: number; /** screen y of the globe centre (default GLOBE_C.y): push it down for a horizon shot */ cy?: number};
export type GlobeMove = GlobeCam & {t0: number; t1: number};
export const GLOBE_C = {x: W / 2, y: 900};

const ease = Easing.bezier(0.65, 0, 0.35, 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Camera at `ms` from a start and a list of eased moves (longitude takes the short way round). */
export const globeAt = (ms: number, start: GlobeCam, moves: GlobeMove[]): GlobeCam => {
	let cur = start;
	for (const m of moves) {
		if (ms <= m.t0) return cur;
		const p = Math.min(1, (ms - m.t0) / Math.max(1, m.t1 - m.t0));
		let dLon = m.lon - cur.lon;
		if (dLon > 180) dLon -= 360;
		if (dLon < -180) dLon += 360;
		const e = ease(p);
		const next = {lon: cur.lon + dLon * e, lat: lerp(cur.lat, m.lat, e), r: Math.exp(lerp(Math.log(cur.r), Math.log(m.r), e)), cy: lerp(cur.cy ?? GLOBE_C.y, m.cy ?? GLOBE_C.y, e)};
		if (p < 1) return next;
		cur = {lon: m.lon, lat: m.lat, r: m.r, cy: m.cy};
	}
	return cur;
};

export const projectionFor = (cam: GlobeCam) =>
	geoOrthographic()
		.scale(cam.r)
		.translate([GLOBE_C.x, cam.cy ?? GLOBE_C.y])
		.rotate([-cam.lon, -cam.lat])
		.clipAngle(90);

/** Screen position of a point, whether it is on the visible hemisphere, and z (1 = facing the camera, 0 = on the limb). */
export const globePoint = (cam: GlobeCam, ll: [number, number]) => {
	const p = projectionFor(cam)(ll) ?? [-9999, -9999];
	const d = geoDistance(ll, [cam.lon, cam.lat]);
	return {x: p[0], y: p[1], visible: d < Math.PI / 2 - 0.05, z: Math.cos(d)};
};

/**
 * A camera that looks at `at` obliquely: the globe centre sits `tilt` degrees south of the target and drops down the
 * screen, so the target stands at screen y `y` with the surface foreshortened and the horizon curving above it.
 */
export const aim = (at: [number, number], r: number, tilt = 0, y = GLOBE_C.y): GlobeCam => ({lon: at[0], lat: at[1] - tilt, r, cy: y + r * Math.sin(tilt * (Math.PI / 180))});

/** Seeded stars that drift slowly as the globe turns (parallax). */
const STARS = Array.from({length: 260}, (_, i) => {
	const h = (n: number) => {
		const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
		return x - Math.floor(x);
	};
	return {x: h(1), y: h(2), s: 0.6 + h(3) * 2.2, a: 0.25 + h(4) * 0.75, tw: h(5) * 6.28};
});
const StarField: React.FC<{lon: number}> = ({lon}) => {
	const shift = ((lon * 3) % W + W) % W;
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
			{STARS.map((st, i) => {
				const x = (st.x * W - shift + W) % W;
				return <circle key={i} cx={x} cy={st.y * H} r={st.s} fill="white" opacity={st.a * (0.75 + 0.25 * Math.sin(lon * 0.7 + st.tw))} />;
			})}
		</svg>
	);
};

// ---------- countries ----------
const topo = world50 as unknown as Topology<{countries: GeometryCollection<{name: string}>}>;
const COUNTRIES = feature(topo, topo.objects.countries) as FeatureCollection<Geometry, {name: string}>;
const BORDERS = mesh(topo, topo.objects.countries, (a, b) => a !== b);
const byName = new Map(COUNTRIES.features.map((f) => [f.properties.name, f]));
/** Historic regions drawn by hand (approximate), usable anywhere a country name is. Rings are fixed to d3's winding. */
const REGION_RINGS: Record<string, [number, number][]> = {
	// Roman Macedonia around AD 50 (simplified): Albania's coast to the Nestos, Olympus to the Balkan hills
	'Ancient Macedonia': [
		[19.5, 41.0], [19.9, 41.6], [20.5, 42.05], [21.5, 42.3], [22.6, 42.3], [23.6, 41.85], [24.7, 41.55], [24.95, 41.1],
		[24.85, 40.93], [24.4, 40.9], [23.9, 40.76], [23.72, 40.68], [23.85, 40.38], [23.4, 40.25], [23.15, 40.3],
		[22.95, 40.6], [22.62, 40.45], [22.55, 40.05], [21.8, 39.85], [21.0, 40.0], [20.4, 40.35], [19.8, 40.55],
	],
};
for (const [name, ring] of Object.entries(REGION_RINGS)) {
	const closed = [...ring, ring[0]];
	let f: Feature<Geometry, {name: string}> = {type: 'Feature', properties: {name}, geometry: {type: 'Polygon', coordinates: [closed]}};
	if (geoArea(f) > 2 * Math.PI) f = {...f, geometry: {type: 'Polygon', coordinates: [[...closed].reverse()]}};
	byName.set(name, f);
}
export const country = (name: string): Feature<Geometry, {name: string}> => {
	const f = byName.get(name);
	if (!f) throw new Error(`No country "${name}" in world-atlas 50m`);
	return f;
};

// ---------- texture ----------
type Tex = {w: number; h: number; d: Uint8ClampedArray; lon0: number; lon1: number; lat0: number; lat1: number};
const loadTex = (src: string, b: {lon0: number; lon1: number; lat0: number; lat1: number}) =>
	new Promise<Tex>((res, rej) => {
		const img = new Image();
		img.crossOrigin = 'anonymous';
		img.onload = () => {
			const c = document.createElement('canvas');
			c.width = img.naturalWidth;
			c.height = img.naturalHeight;
			const g = c.getContext('2d')!;
			g.drawImage(img, 0, 0);
			res({w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data, ...b});
		};
		img.onerror = rej;
		img.src = src;
	});
let TEX: Promise<[Tex, Tex]> | null = null;
const textures = () =>
	(TEX ??= Promise.all([
		loadTex(staticFile('world.jpg'), {lon0: -180, lon1: 180, lat0: -90, lat1: 90}),
		loadTex(staticFile('region.jpg'), {lon0: -12, lon1: 52, lat0: 18, lat1: 48}),
	]));

const D2R = Math.PI / 180;

/** Bilinear sample of texture t at (lon, lat) into out[o..o+2]; returns false when outside its bounds. */
const sample = (t: Tex, lon: number, lat: number, out: Uint8ClampedArray, o: number, k: number) => {
	const u = ((lon - t.lon0) / (t.lon1 - t.lon0)) * t.w - 0.5;
	const v = ((t.lat1 - lat) / (t.lat1 - t.lat0)) * t.h - 0.5;
	if (u < 0 || v < 0 || u >= t.w - 1 || v >= t.h - 1) return false;
	const x = u | 0;
	const y = v | 0;
	const fx = u - x;
	const fy = v - y;
	const i00 = (y * t.w + x) * 4;
	const i10 = i00 + 4;
	const i01 = i00 + t.w * 4;
	const i11 = i01 + 4;
	const d = t.d;
	for (let c = 0; c < 3; c++) {
		const top = d[i00 + c] + (d[i10 + c] - d[i00 + c]) * fx;
		const bot = d[i01 + c] + (d[i11 + c] - d[i01 + c]) * fx;
		out[o + c] = (top + (bot - top) * fy) * k;
	}
	return true;
};

/** The sphere itself (canvas), atmosphere and background. Draws synchronously every frame once the maps are loaded. */
export const GlobeSurface: React.FC<{cam: GlobeCam; dim?: number; stars?: boolean}> = ({cam, dim = 0, stars = false}) => {
	const ref = useRef<HTMLCanvasElement>(null);
	const [tex, setTex] = useState<[Tex, Tex] | null>(null);
	const {delayRender, continueRender, cancelRender} = useDelayRender();
	const [handle] = useState(() => delayRender('Loading globe textures'));
	useEffect(() => {
		textures()
			.then((t) => {
				setTex(t);
				continueRender(handle);
			})
			.catch((e) => cancelRender(e));
	}, [handle, continueRender, cancelRender]);

	useLayoutEffect(() => {
		const c = ref.current;
		if (!c || !tex) return;
		const g = c.getContext('2d')!;
		const img = g.createImageData(W, H);
		const out = img.data;
		const [world, region] = tex;
		const {r} = cam;
		const CY = cam.cy ?? GLOBE_C.y;
		const lam0 = cam.lon * D2R;
		const phi0 = cam.lat * D2R;
		const sp = Math.sin(phi0);
		const cp = Math.cos(phi0);
		const x0 = Math.max(0, Math.floor(GLOBE_C.x - r));
		const x1 = Math.min(W, Math.ceil(GLOBE_C.x + r));
		const y0 = Math.max(0, Math.floor(CY - r));
		const y1 = Math.min(H, Math.ceil(CY + r));
		const useRegion = r > 900;
		for (let py = y0; py < y1; py++) {
			const ny = -(py + 0.5 - CY) / r;
			for (let px = x0; px < x1; px++) {
				const nx = (px + 0.5 - GLOBE_C.x) / r;
				const rho2 = nx * nx + ny * ny;
				if (rho2 >= 1) continue;
				const z = Math.sqrt(1 - rho2);
				// inverse orthographic: rotate the view vector back to geographic coordinates
				const lat = Math.asin(ny * cp + z * sp);
				const lon = lam0 + Math.atan2(nx, z * cp - ny * sp);
				const lonD = ((((lon / D2R + 180) % 360) + 360) % 360) - 180; // any number of turns (the camera may spin past 360°)
				const latD = Math.max(-89.99, Math.min(89.99, lat / D2R));
				const o = (py * W + px) * 4;
				const shade = (0.5 + 0.5 * Math.pow(z, 0.6)) * (1 - dim);
				if (!(useRegion && sample(region, lonD, latD, out, o, shade))) sample(world, lonD, latD, out, o, shade);
				// soft edge (1.5 px anti-alias at the limb)
				const edge = Math.min(1, (1 - Math.sqrt(rho2)) * r / 1.5);
				out[o + 3] = 255 * edge;
			}
		}
		g.putImageData(img, 0, 0);
	}, [cam, tex, dim]);

	const {r} = cam;
	const cy = cam.cy ?? GLOBE_C.y;
	return (
		<>
			{/* deep-space background */}
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 47%, #0d1d3f 0%, #060c1d 55%, #02040a 100%)'}} />
			{stars ? <StarField lon={cam.lon} /> : null}
			{/* atmosphere glow behind the limb */}
			<div
				style={{
					position: 'absolute',
					left: GLOBE_C.x - r,
					top: cy - r,
					width: 2 * r,
					height: 2 * r,
					borderRadius: '50%',
					boxShadow: `0 0 ${Math.min(120, r * 0.12)}px ${Math.min(40, r * 0.04)}px rgba(110,170,255,.55), 0 0 ${Math.min(260, r * 0.3)}px rgba(60,110,255,.35)`,
				}}
			/>
			<canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />
			{/* rim light: a thin bright edge and a blue haze inside the limb */}
			<div
				style={{
					position: 'absolute',
					left: GLOBE_C.x - r,
					top: cy - r,
					width: 2 * r,
					height: 2 * r,
					borderRadius: '50%',
					background: 'radial-gradient(circle, rgba(0,0,0,0) 78%, rgba(120,175,255,.18) 93%, rgba(170,210,255,.45) 100%)',
				}}
			/>
		</>
	);
};

/** Faint borders of every country on the visible hemisphere. */
export const GlobeBorders: React.FC<{cam: GlobeCam; opacity?: number}> = ({cam, opacity = 0.28}) => {
	const path = geoPath(projectionFor(cam));
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
			<path d={path(BORDERS) ?? ''} fill="none" stroke="white" strokeOpacity={opacity} strokeWidth={1.2} strokeLinejoin="round" />
		</svg>
	);
};

/**
 * Countries that light up: the glowing border draws itself on (0–30 f), then the colour fills (14–34 f) with a soft
 * pop; `out` fades them. Several countries share one start.
 */
export const GlobeCountries: React.FC<{cam: GlobeCam; names: string[]; color: string; frame: number; start: number; end?: number; opacity?: number}> = ({
	cam,
	names,
	color,
	frame,
	start,
	end = 1e9,
	opacity = 0.78,
}) => {
	const uid = React.useId().replace(/:/g, '');
	const feats = useMemo(() => names.map(country), [names]);
	if (frame < start || frame > end) return null;
	const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const e = Easing.bezier(0.16, 1, 0.3, 1);
	const draw = interpolate(frame, [start, start + 30], [0, 1], {...k, easing: e});
	const fill = interpolate(frame, [start + 14, start + 34], [0, 1], {...k, easing: e});
	const out = interpolate(frame, [end - 8, end], [1, 0], k);
	const pulse = 0.85 + 0.15 * Math.sin((frame - start) / 16);
	const path = geoPath(projectionFor(cam));
	const d = feats.map((f) => path(f as GeoPermissibleObjects) ?? '').join(' ');
	if (!d) return null;
	const stroke = {pathLength: 1, strokeDasharray: `${draw} 1`, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const, fill: 'none'};
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}} opacity={out}>
			<defs>
				<filter id={`gl${uid}`} x="-20%" y="-20%" width="140%" height="140%">
					<feGaussianBlur stdDeviation="6" />
				</filter>
			</defs>
			<path d={d} fill={color} fillOpacity={opacity * fill} filter={`url(#gl${uid})`} />
			<path d={d} fill={color} fillOpacity={opacity * fill} />
			<path d={d} {...stroke} stroke={color} strokeOpacity={0.45 * pulse} strokeWidth={14} />
			<path d={d} {...stroke} stroke="white" strokeWidth={2.4} />
		</svg>
	);
};

// ---------- flags (simple, accurate civil flags only) ----------
const FLAGS: Record<string, React.ReactNode> = {
	russia: (
		<>
			<rect width={60} height={20} fill="#fff" />
			<rect y={20} width={60} height={20} fill="#0039a6" />
			<rect y={40} width={60} height={20} fill="#d52b1e" />
		</>
	),
	serbia: (
		<>
			<rect width={60} height={20} fill="#c6363c" />
			<rect y={20} width={60} height={20} fill="#0c4076" />
			<rect y={40} width={60} height={20} fill="#fff" />
		</>
	),
	ukraine: (
		<>
			<rect width={60} height={30} fill="#0057b7" />
			<rect y={30} width={60} height={30} fill="#ffd700" />
		</>
	),
	italy: (
		<>
			<rect width={20} height={60} fill="#009246" />
			<rect x={20} width={20} height={60} fill="#fff" />
			<rect x={40} width={20} height={60} fill="#ce2b37" />
		</>
	),
	spain: (
		<>
			<rect width={60} height={60} fill="#aa151b" />
			<rect y={15} width={60} height={30} fill="#f1bf00" />
		</>
	),
	portugal: (
		<>
			<rect width={60} height={60} fill="#da291c" />
			<rect width={24} height={60} fill="#046a38" />
			<circle cx={24} cy={30} r={11} fill="none" stroke="#ffe900" strokeWidth={3} />
			<path d="M17.5 23.5 H30.5 V32 Q30.5 38 24 40 Q17.5 38 17.5 32 Z" fill="#fff" stroke="#da291c" strokeWidth={2.2} />
			{[[24, 27], [21, 31], [27, 31], [24, 35]].map(([x, y]) => (
				<rect key={`${x}${y}`} x={x - 1.6} y={y - 2} width={3.2} height={4} fill="#003399" />
			))}
		</>
	),
	india: (
		<>
			<rect width={60} height={20} fill="#ff9933" />
			<rect y={20} width={60} height={20} fill="#fff" />
			<rect y={40} width={60} height={20} fill="#138808" />
			<circle cx={30} cy={30} r={7} fill="none" stroke="#000080" strokeWidth={1.6} />
			<circle cx={30} cy={30} r={1.4} fill="#000080" />
		</>
	),
	vatican: (
		<>
			<rect width={30} height={60} fill="#ffe000" />
			<rect x={30} width={30} height={60} fill="#fff" />
			<path d="M38 18 L48 38 M48 18 L38 38" stroke="#b8860b" strokeWidth={3} strokeLinecap="round" />
		</>
	),
	georgia: (
		<>
			<rect width={60} height={60} fill="#fff" />
			<rect x={25} width={10} height={60} fill="#e30a17" />
			<rect y={25} width={60} height={10} fill="#e30a17" />
			{[
				[12, 12],
				[48, 12],
				[12, 48],
				[48, 48],
			].map(([x, y]) => (
				<g key={`${x}${y}`} fill="#e30a17">
					<rect x={x - 1.5} y={y - 5} width={3} height={10} />
					<rect x={x - 5} y={y - 1.5} width={10} height={3} />
				</g>
			))}
		</>
	),
	ethiopia: (
		<>
			<rect width={60} height={20} fill="#078930" />
			<rect y={20} width={60} height={20} fill="#fcdd09" />
			<rect y={40} width={60} height={20} fill="#da121a" />
			<circle cx={30} cy={30} r={11} fill="#0f47af" />
			<path d="M30 21 L32.4 27.6 L39.5 27.6 L33.8 31.9 L36 38.5 L30 34.4 L24 38.5 L26.2 31.9 L20.5 27.6 L27.6 27.6 Z" fill="none" stroke="#fcdd09" strokeWidth={1.4} />
		</>
	),
	uk: (
		<>
			<rect width={60} height={60} fill="#012169" />
			<path d="M0 0 L60 60 M60 0 L0 60" stroke="#fff" strokeWidth={12} />
			<path d="M0 0 L60 60 M60 0 L0 60" stroke="#c8102e" strokeWidth={4} />
			<path d="M30 0 V60 M0 30 H60" stroke="#fff" strokeWidth={18} />
			<path d="M30 0 V60 M0 30 H60" stroke="#c8102e" strokeWidth={10} />
		</>
	),
};

/** Round flag pin (or a coloured dot) with a label, standing on a point of the globe. Hidden on the far side. */
export const GlobePin: React.FC<{cam: GlobeCam; at: [number, number]; flag?: keyof typeof FLAGS; label?: string; frame: number; start: number; end?: number; size?: number; labelBelow?: boolean}> = ({
	cam,
	at,
	flag,
	label,
	frame,
	start,
	end = 1e9,
	size = 58,
	labelBelow,
}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, at);
	if (!p.visible) return null;
	const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const s = interpolate(frame, [start, start + 5, start + 8], [0, 1.18, 1], k);
	const o = interpolate(frame, [end - 6, end], [1, 0], k);
	return (
		<div style={{position: 'absolute', left: p.x, top: p.y, translate: '-50% -50%', opacity: o, scale: String(s)}}>
			<div style={{width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: '4px solid white', boxShadow: '0 0 0 3px rgba(0,0,0,.35), 0 6px 14px rgba(0,0,0,.55)', background: '#d63a2c'}}>
				{flag ? (
					<svg viewBox="0 0 60 60" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
						{FLAGS[flag]}
					</svg>
				) : null}
			</div>
			{label ? (
				<div
					style={{
						position: 'absolute',
						left: '50%',
						top: labelBelow ? size + 10 : -46,
						translate: '-50% 0',
						fontFamily: sans,
						fontWeight: 800,
						fontSize: 34,
						color: 'white',
						whiteSpace: 'nowrap',
						textShadow: '0 2px 8px rgba(0,0,0,.95), 0 0 2px #000',
					}}
				>
					{label}
				</div>
			) : null}
		</div>
	);
};

/** Red attention circle around a point (the reference hook's "circled Cuba"). */
export const GlobeCircle: React.FC<{cam: GlobeCam; at: [number, number]; radius: number; frame: number; start: number; end: number; color?: string}> = ({cam, at, radius, frame, start, end, color = '#ff3b30'}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, at);
	if (!p.visible) return null;
	const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const draw = interpolate(frame, [start, start + 10], [0, 1], {...k, easing: Easing.out(Easing.cubic)});
	const o = interpolate(frame, [end - 6, end], [1, 0], k);
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}} opacity={o}>
			<ellipse cx={p.x} cy={p.y} rx={radius} ry={radius * 0.82} fill="none" stroke={color} strokeWidth={8} pathLength={1} strokeDasharray={`${draw} 1`} transform={`rotate(-20 ${p.x} ${p.y})`} strokeLinecap="round" style={{filter: 'drop-shadow(0 0 6px rgba(0,0,0,.6))'}} />
		</svg>
	);
};

/** A route drawn on the globe along the great circle from `from` to `to` (draws on over `dur` frames), with a glowing head. */
export const GlobeRoute: React.FC<{cam: GlobeCam; from: [number, number]; to: [number, number]; frame: number; start: number; dur: number; end?: number; color?: string; width?: number}> = ({
	cam,
	from,
	to,
	frame,
	start,
	dur,
	end = 1e9,
	color = '#ffd23f',
	width = 9,
}) => {
	if (frame < start || frame > end) return null;
	const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...k, easing: Easing.inOut(Easing.cubic)});
	const o = interpolate(frame, [end - 8, end], [1, 0], k);
	const interp = geoInterpolate(from, to);
	const n = 90;
	const pts: {x: number; y: number; visible: boolean}[] = [];
	for (let i = 0; i <= Math.round(n * t); i++) pts.push(globePoint(cam, interp(i / n) as [number, number]));
	const segs: string[] = [];
	let cur = '';
	for (const p of pts) {
		if (p.visible) cur += `${cur ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
		else if (cur) {
			segs.push(cur);
			cur = '';
		}
	}
	if (cur) segs.push(cur);
	const head = pts[pts.length - 1];
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}} opacity={o}>
			{segs.map((d, i) => (
				<g key={i}>
					<path d={d} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth={width + 6} strokeLinecap="round" strokeLinejoin="round" />
					<path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${width * 2.2} ${width * 1.4}`} style={{filter: `drop-shadow(0 0 8px ${color})`}} />
				</g>
			))}
			{head && head.visible ? <circle cx={head.x} cy={head.y} r={width * 1.4} fill="white" stroke={color} strokeWidth={5} style={{filter: `drop-shadow(0 0 10px ${color})`}} /> : null}
		</svg>
	);
};

/**
 * Countries outlined in a thin luminous line (no fill): a soft glow under a crisp core, drawn on along the border.
 */
export const GlobeOutline: React.FC<{cam: GlobeCam; names: string[]; frame: number; start: number; end?: number; color?: string; width?: number}> = ({
	cam,
	names,
	frame,
	start,
	end = 1e9,
	color = '#ffd27a',
	width = 2.6,
}) => {
	const uid = React.useId().replace(/:/g, '');
	const feats = useMemo(() => names.map(country), [names]);
	if (frame < start || frame > end) return null;
	const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const draw = interpolate(frame, [start, start + 26], [0, 1], {...k, easing: Easing.bezier(0.16, 1, 0.3, 1)});
	const o = interpolate(frame, [end - 8, end], [1, 0], k);
	const pulse = 0.8 + 0.2 * Math.sin((frame - start) / 9);
	const path = geoPath(projectionFor(cam));
	const d = feats.map((f) => path(f as GeoPermissibleObjects) ?? '').join(' ');
	if (!d) return null;
	const st = {pathLength: 1, strokeDasharray: `${draw} 1`, fill: 'none', strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}} opacity={o}>
			<defs>
				<filter id={`ol${uid}`} x="-20%" y="-20%" width="140%" height="140%">
					<feGaussianBlur stdDeviation="7" />
				</filter>
			</defs>
			<path d={d} fill={color} fillOpacity={0.07 * draw} stroke="none" />
			<path d={d} {...st} stroke={color} strokeOpacity={0.9 * pulse} strokeWidth={width * 5} filter={`url(#ol${uid})`} />
			<path d={d} {...st} stroke={color} strokeWidth={width} />
			<path d={d} {...st} stroke="white" strokeOpacity={0.85} strokeWidth={width * 0.45} />
		</svg>
	);
};

/**
 * Glowing "tomb rings" lying flat on the surface (true geodesic circles, so they foreshorten with the camera): two
 * concentric gold rings that breathe, a soft disc of light, and a ripple that keeps rolling outward. `px` is the outer
 * radius on screen when the point faces the camera.
 */
export const GlobeRing: React.FC<{cam: GlobeCam; at: [number, number]; frame: number; start: number; end?: number; px?: number; color?: string; strength?: number}> = ({
	cam,
	at,
	frame,
	start,
	end = 1e9,
	px = 70,
	color = '#ffd27a',
	strength = 1,
}) => {
	const uid = React.useId().replace(/:/g, '');
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, at);
	if (!p.visible) return null;
	const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const grow = interpolate(frame, [start, start + 14], [0, 1], {...k, easing: Easing.out(Easing.back(1.8))});
	const o = interpolate(frame, [end - 8, end], [1, 0], k) * Math.min(1, p.z * 3) * strength;
	const deg = px / (cam.r * D2R);
	const path = geoPath(projectionFor(cam));
	const circle = (f: number) => path(geoCircle().center(at).radius(Math.max(0.001, deg * f)).precision(3)()) ?? '';
	const t = frame - start;
	const breathe = 1 + 0.06 * Math.sin(t / 7);
	const ripple = (t % 40) / 40;
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible', mixBlendMode: 'screen'}} opacity={o}>
			<defs>
				<filter id={`rg${uid}`} x="-50%" y="-50%" width="200%" height="200%">
					<feGaussianBlur stdDeviation="6" />
				</filter>
				<filter id={`rd${uid}`} x="-50%" y="-50%" width="200%" height="200%">
					<feGaussianBlur stdDeviation="14" />
				</filter>
			</defs>
			<path d={circle(0.75 * grow)} fill={color} fillOpacity={0.35} filter={`url(#rd${uid})`} />
			<path d={circle((0.6 + 0.9 * ripple) * grow)} fill="none" stroke={color} strokeWidth={3} strokeOpacity={0.8 * (1 - ripple)} />
			<path d={circle(breathe * grow)} fill="none" stroke={color} strokeWidth={10} strokeOpacity={0.55} filter={`url(#rg${uid})`} />
			<path d={circle(breathe * grow)} fill="none" stroke={color} strokeWidth={3.2} />
			<path d={circle(0.55 * (2 - breathe) * grow)} fill="none" stroke="#fff4d0" strokeWidth={2.4} strokeOpacity={0.9} />
		</svg>
	);
};

/** Mix a #rrggbb colour with white (t = 0..1). */
const tint = (hex: string, t: number) => {
	const n = parseInt(hex.slice(1), 16);
	const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * t));
	return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const shade = (hex: string, k: number) => {
	const n = parseInt(hex.slice(1), 16);
	const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k));
	return `rgb(${c[0]},${c[1]},${c[2]})`;
};

/**
 * Countries raised off the globe like 3D tiles: a soft contact shadow, an extruded side wall, and the top face filled
 * with a dark colour under a bright bevelled border. The tile rises over ~14 frames; `height` is the extrusion in px.
 */
export const GlobeCountry3D: React.FC<{cam: GlobeCam; names: string[]; color: string; frame: number; start: number; end?: number; height?: number; opacity?: number}> = ({
	cam,
	names,
	color,
	frame,
	start,
	end = 1e9,
	height,
	opacity = 0.9,
}) => {
	const uid = React.useId().replace(/:/g, '');
	const feats = useMemo(() => names.map(country), [names]);
	if (frame < start || frame > end) return null;
	const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const rise = interpolate(frame, [start, start + 16], [0, 1], {...k, easing: Easing.out(Easing.back(1.6))});
	const fade = interpolate(frame, [start, start + 6], [0, 1], k) * interpolate(frame, [end - 8, end], [1, 0], k);
	const H3 = (height ?? Math.max(8, Math.min(18, cam.r * 0.008))) * rise;
	const path = geoPath(projectionFor(cam));
	const d = feats.map((f) => path(f as GeoPermissibleObjects) ?? '').join(' ');
	if (!d) return null;
	const steps = Math.max(1, Math.round(H3));
	const wall = shade(color, 0.45);
	const glint = 0.75 + 0.25 * Math.sin((frame - start) / 10);
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}} opacity={fade}>
			<defs>
				<filter id={`sh${uid}`} x="-20%" y="-20%" width="140%" height="140%">
					<feGaussianBlur stdDeviation="8" />
				</filter>
				<filter id={`gw${uid}`} x="-20%" y="-20%" width="140%" height="140%">
					<feGaussianBlur stdDeviation="4" />
				</filter>
				<linearGradient id={`tf${uid}`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor={tint(color, 0.18)} />
					<stop offset="1" stopColor={shade(color, 0.8)} />
				</linearGradient>
			</defs>
			{/* contact shadow on the ground */}
			<path d={d} transform={`translate(${H3 * 0.35} ${H3 * 0.6})`} fill="black" fillOpacity={0.55} filter={`url(#sh${uid})`} />
			{/* extruded wall: the outline stacked from the ground up */}
			{Array.from({length: steps}, (_, i) => (
				<path key={i} d={d} transform={`translate(0 ${-(i * H3) / steps})`} fill={wall} stroke={shade(color, 0.3)} strokeWidth={1} />
			))}
			{/* top face */}
			<g transform={`translate(0 ${-H3})`}>
				<path d={d} fill={`url(#tf${uid})`} fillOpacity={opacity} stroke="none" />
				<path d={d} fill="none" stroke={tint(color, 0.55)} strokeWidth={7} strokeOpacity={0.55 * glint} filter={`url(#gw${uid})`} strokeLinejoin="round" />
				<path d={d} fill="none" stroke={tint(color, 0.7)} strokeWidth={2.6} strokeLinejoin="round" />
			</g>
		</svg>
	);
};

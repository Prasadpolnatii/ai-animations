import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Easing, interpolate, staticFile, useDelayRender} from 'remotion';
import {geoDistance, geoInterpolate, geoOrthographic, geoPath, type GeoPermissibleObjects} from 'd3-geo';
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
export type GlobeCam = {lon: number; lat: number; r: number};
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
		const next = {lon: cur.lon + dLon * e, lat: lerp(cur.lat, m.lat, e), r: Math.exp(lerp(Math.log(cur.r), Math.log(m.r), e))};
		if (p < 1) return next;
		cur = {lon: m.lon, lat: m.lat, r: m.r};
	}
	return cur;
};

export const projectionFor = (cam: GlobeCam) =>
	geoOrthographic()
		.scale(cam.r)
		.translate([GLOBE_C.x, GLOBE_C.y])
		.rotate([-cam.lon, -cam.lat])
		.clipAngle(90);

/** Screen position of a point and whether it is on the visible hemisphere. */
export const globePoint = (cam: GlobeCam, ll: [number, number]) => {
	const p = projectionFor(cam)(ll) ?? [-9999, -9999];
	const visible = geoDistance(ll, [cam.lon, cam.lat]) < Math.PI / 2 - 0.05;
	return {x: p[0], y: p[1], visible};
};

// ---------- countries ----------
const topo = world50 as unknown as Topology<{countries: GeometryCollection<{name: string}>}>;
const COUNTRIES = feature(topo, topo.objects.countries) as FeatureCollection<Geometry, {name: string}>;
const BORDERS = mesh(topo, topo.objects.countries, (a, b) => a !== b);
const byName = new Map(COUNTRIES.features.map((f) => [f.properties.name, f]));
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
export const GlobeSurface: React.FC<{cam: GlobeCam; dim?: number}> = ({cam, dim = 0}) => {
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
		const lam0 = cam.lon * D2R;
		const phi0 = cam.lat * D2R;
		const sp = Math.sin(phi0);
		const cp = Math.cos(phi0);
		const x0 = Math.max(0, Math.floor(GLOBE_C.x - r));
		const x1 = Math.min(W, Math.ceil(GLOBE_C.x + r));
		const y0 = Math.max(0, Math.floor(GLOBE_C.y - r));
		const y1 = Math.min(H, Math.ceil(GLOBE_C.y + r));
		const useRegion = r > 900;
		for (let py = y0; py < y1; py++) {
			const ny = -(py + 0.5 - GLOBE_C.y) / r;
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
	return (
		<>
			{/* deep-space background */}
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 47%, #0d1d3f 0%, #060c1d 55%, #02040a 100%)'}} />
			{/* atmosphere glow behind the limb */}
			<div
				style={{
					position: 'absolute',
					left: GLOBE_C.x - r,
					top: GLOBE_C.y - r,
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
					top: GLOBE_C.y - r,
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

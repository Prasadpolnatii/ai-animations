import React from 'react';
import {Easing, Img, interpolate, spring, staticFile} from 'remotion';
import {geoPath, type GeoPermissibleObjects} from 'd3-geo';
import {GlobeCam, globePoint, projectionFor} from '../components/Globe';
import {H, W} from '../lib/camera';
import {sans} from '../lib/fonts';
import manifest from '../cast-manifest.json';

// Cinematic globe effects for the Thomas reel: light pillars, buildings that spring out of the ground, thin gold
// leader-line callouts (instead of opaque pills), outline tags, monsoon wind streaks.
type LL = [number, number];
const DIMS = manifest as Record<string, number[]>;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const GOLD = '#ffd27a';
const hash = (i: number, n: number) => {
	const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
	return x - Math.floor(x);
};
const vis = (frame: number, start: number, end: number, fin = 6, fout = 8) =>
	Math.min(interpolate(frame, [start, start + fin], [0, 1], K), interpolate(frame, [end - fout, end], [1, 0], K));

/** Building width on screen for the current zoom: small on the whole Earth, big in the horizon shots. */
export const bw = (cam: GlobeCam, k = 1) => Math.max(110, Math.min(400, cam.r * 0.2)) * k;

/**
 * A vertical shaft of light rising from a point of the globe to the top of the frame (gold → transparent): a wide soft
 * beam, a hot core and sparks drifting up inside it. Shoots up over ~10 frames.
 */
export const LightPillar: React.FC<{cam: GlobeCam; at: LL; frame: number; start: number; end?: number; width?: number; strength?: number}> = ({
	cam,
	at,
	frame,
	start,
	end = 1e9,
	width = 90,
	strength = 1,
}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, at);
	if (!p.visible || p.y < -50 || p.x < -200 || p.x > W + 200) return null;
	const t = frame - start;
	const rise = interpolate(t, [0, 11], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	const flash = interpolate(t, [4, 10, 30], [0, 1, 0], K);
	const o = vis(frame, start, end, 3, 10) * Math.min(1, p.z * 3) * strength;
	const hgt = p.y + 60;
	const shimmer = 0.85 + 0.15 * Math.sin(t / 3.1) * Math.sin(t / 5.3);
	const sparks = Array.from({length: 12}, (_, i) => {
		const speed = 6 + hash(i, 1) * 10;
		const y = p.y - (((t * speed + hash(i, 2) * hgt) % hgt) + 0);
		const x = p.x + (hash(i, 3) - 0.5) * width * 0.8 + Math.sin(t / 8 + i) * 4;
		const a = interpolate(p.y - y, [0, hgt * 0.15, hgt * 0.8, hgt], [0, 1, 0.6, 0], K) * rise;
		return {x, y, a, s: 1.5 + hash(i, 4) * 2.8};
	});
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o, mixBlendMode: 'screen', pointerEvents: 'none'}}>
			{/* wide halo */}
			<div style={{position: 'absolute', left: p.x - width * 1.2, top: p.y - hgt, width: width * 2.4, height: hgt, transformOrigin: '50% 100%', scale: `1 ${rise}`, background: `linear-gradient(0deg, rgba(255,200,110,${0.42 * shimmer}) 0%, rgba(255,190,90,.16) 45%, rgba(255,190,90,0) 100%)`, filter: 'blur(22px)'}} />
			{/* beam */}
			<div style={{position: 'absolute', left: p.x - width / 2, top: p.y - hgt, width, height: hgt, transformOrigin: '50% 100%', scale: `1 ${rise}`, background: 'linear-gradient(0deg, rgba(255,214,140,.85) 0%, rgba(255,205,120,.35) 40%, rgba(255,205,120,0) 100%)', filter: 'blur(7px)', maskImage: 'linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent)'}} />
			{/* hot core */}
			<div style={{position: 'absolute', left: p.x - width * 0.09, top: p.y - hgt, width: width * 0.18, height: hgt, transformOrigin: '50% 100%', scale: `1 ${rise}`, background: 'linear-gradient(0deg, #fffdf2 0%, rgba(255,240,200,.7) 35%, rgba(255,230,180,0) 90%)', filter: 'blur(2px)'}} />
			{/* base flare */}
			<div style={{position: 'absolute', left: p.x - width * 0.9, top: p.y - width * 0.22, width: width * 1.8, height: width * 0.44, borderRadius: '50%', background: `radial-gradient(ellipse, rgba(255,240,200,${0.8 + flash * 0.2}) 0%, rgba(255,200,110,.35) 40%, rgba(255,200,110,0) 70%)`, scale: String(0.8 + flash * 0.5)}} />
			<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
				{sparks.map((s, i) => (
					<circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff6d8" opacity={s.a} />
				))}
			</svg>
		</div>
	);
};

/**
 * One of the owner's building PNGs springing up out of the ground at a point of the globe (spring on scaleY with a
 * squash on X), standing on its bottom centre, with a contact shadow. Hidden on the far side, fades near the limb.
 */
export const PopBuilding: React.FC<{cam: GlobeCam; at: LL; name: string; frame: number; start: number; end?: number; width: number; fps?: number; dy?: number}> = ({
	cam,
	at,
	name,
	frame,
	start,
	end = 1e9,
	width,
	fps = 30,
	dy = 6,
}) => {
	if (frame < start || frame > end || !DIMS[name]) return null;
	const p = globePoint(cam, at);
	if (!p.visible) return null;
	const d = DIMS[name];
	const h = (width * d[1]) / d[0];
	const s = spring({frame: frame - start, fps, config: {damping: 8, stiffness: 150, mass: 0.75}});
	const sy = s;
	const sx = 1 + (1 - Math.min(1, s)) * 0.35 - Math.max(0, s - 1) * 0.5;
	const o = vis(frame, start, end, 2, 8) * Math.min(1, p.z * 4);
	return (
		<div style={{position: 'absolute', left: p.x, top: p.y + dy, opacity: o}}>
			<div style={{position: 'absolute', left: -width * 0.55, top: -width * 0.07, width: width * 1.1, height: width * 0.14, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 70%)', scale: `${Math.min(1, s)} 1`}} />
			<Img
				src={staticFile(`cast/${name}.png`)}
				style={{position: 'absolute', left: -width / 2, top: -h, width, height: h, transformOrigin: '50% 100%', scale: `${sx} ${sy}`, filter: 'drop-shadow(0 0 18px rgba(255,210,130,.55)) drop-shadow(0 10px 14px rgba(0,0,0,.5))'}}
			/>
		</div>
	);
};

/**
 * Thin gold leader line from a point to a label (no badge): a glowing dot with a ring on the point, a line that draws
 * out to an elbow and along, then the title (and an optional gold sub-line) slides in above the line's end.
 */
export const Callout: React.FC<{
	x: number;
	y: number;
	frame: number;
	start: number;
	end?: number;
	title: string;
	sub?: string;
	dx?: number;
	dy?: number;
	run?: number;
	size?: number;
	color?: string;
	dot?: boolean;
}> = ({x, y, frame, start, end = 1e9, title, sub, dx = 70, dy = -110, run = 60, size = 42, color = GOLD, dot = true}) => {
	if (frame < start || frame > end) return null;
	const t = frame - start;
	const o = vis(frame, start, end, 1, 8);
	const ex = x + dx;
	const ey = y + dy;
	const dir = Math.sign(dx) || 1;
	const textW = Math.max(title.length * size * 0.62, (sub?.length ?? 0) * size * 0.46);
	const fx = ex + dir * run;
	const draw = interpolate(t, [0, 10], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	const txt = interpolate(t, [7, 15], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	const lineEnd = fx + dir * textW;
	const dPath = `M${x} ${y} L${ex} ${ey} L${lineEnd} ${ey}`;
	const left = dir > 0 ? fx : lineEnd;
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o, pointerEvents: 'none'}}>
			<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<path d={dPath} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth={5} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinejoin="round" />
				<path d={dPath} fill="none" stroke={color} strokeWidth={2.4} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinejoin="round" style={{filter: `drop-shadow(0 0 4px ${color})`}} />
				{dot ? (
					<>
						<circle cx={x} cy={y} r={6 + 10 * ((t % 30) / 30)} fill="none" stroke={color} strokeWidth={2} opacity={1 - (t % 30) / 30} />
						<circle cx={x} cy={y} r={6} fill="#fff6d8" stroke={color} strokeWidth={2.5} style={{filter: `drop-shadow(0 0 6px ${color})`}} />
					</>
				) : null}
			</svg>
			<div
				style={{
					position: 'absolute',
					left,
					top: ey - size * 1.18,
					width: textW,
					textAlign: dir > 0 ? 'left' : 'right',
					fontFamily: sans,
					fontWeight: 800,
					fontSize: size,
					letterSpacing: size * 0.06,
					textTransform: 'uppercase',
					color: 'white',
					whiteSpace: 'nowrap',
					opacity: txt,
					translate: `${(1 - txt) * dir * -18}px 0`,
					textShadow: '0 2px 10px rgba(0,0,0,.95), 0 0 2px #000',
				}}
			>
				{title}
			</div>
			{sub ? (
				<div
					style={{
						position: 'absolute',
						left,
						top: ey + 8,
						width: textW,
						textAlign: dir > 0 ? 'left' : 'right',
						fontFamily: sans,
						fontWeight: 800,
						fontSize: size * 0.74,
						letterSpacing: 1,
						color,
						whiteSpace: 'nowrap',
						opacity: interpolate(t, [11, 19], [0, 1], K),
						textShadow: '0 2px 8px rgba(0,0,0,.95), 0 0 2px #000',
					}}
				>
					{sub}
				</div>
			) : null}
		</div>
	);
};

/** A callout pinned to a point of the globe (follows the camera; hidden on the far side). */
export const GeoCallout: React.FC<Omit<React.ComponentProps<typeof Callout>, 'x' | 'y'> & {cam: GlobeCam; at: LL}> = ({cam, at, ...rest}) => {
	const p = globePoint(cam, at);
	if (!p.visible) return null;
	return <Callout x={p.x} y={p.y} {...rest} />;
};

/** A small outlined tag (thin border, no fill), e.g. TRADITION under a year card. */
export const Tag: React.FC<{text: string; x?: number; y: number; frame: number; start: number; end?: number; color?: string; size?: number}> = ({
	text,
	x = W / 2,
	y,
	frame,
	start,
	end = 1e9,
	color = GOLD,
	size = 30,
}) => {
	if (frame < start || frame > end) return null;
	const t = frame - start;
	const w = interpolate(t, [0, 10], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', opacity: vis(frame, start, end, 4), display: 'flex', alignItems: 'center', gap: 14}}>
			<div style={{width: 60 * w, height: 2, background: color, boxShadow: `0 0 6px ${color}`}} />
			<div style={{padding: '6px 18px', border: `2px solid ${color}`, borderRadius: 4, background: 'rgba(5,10,25,.35)', fontFamily: sans, fontWeight: 800, fontSize: size, letterSpacing: size * 0.22, color, whiteSpace: 'nowrap', textShadow: '0 2px 6px rgba(0,0,0,.9)', boxShadow: `0 0 12px rgba(255,210,122,.35)`}}>
				{text}
			</div>
			<div style={{width: 60 * w, height: 2, background: color, boxShadow: `0 0 6px ${color}`}} />
		</div>
	);
};

/** A label with a thin gold rule under it (for the cargo items). */
export const LineLabel: React.FC<{text: string; x: number; y: number; frame: number; start: number; end?: number; size?: number}> = ({text, x, y, frame, start, end = 1e9, size = 40}) => {
	if (frame < start || frame > end) return null;
	const t = frame - start;
	const w = interpolate(t, [0, 9], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -100%', opacity: vis(frame, start, end, 4), textAlign: 'center'}}>
			<div style={{fontFamily: sans, fontWeight: 800, fontSize: size, letterSpacing: size * 0.12, color: 'white', whiteSpace: 'nowrap', textShadow: '0 2px 10px rgba(0,0,0,.95), 0 0 2px #000', translate: `0 ${(1 - w) * 12}px`}}>{text}</div>
			<div style={{height: 2.5, width: `${w * 100}%`, margin: '6px auto 0', background: GOLD, boxShadow: `0 0 8px ${GOLD}`}} />
		</div>
	);
};

/** Monsoon wind: curved streaks from the south-west towards India, drawn on the globe and flowing (dash offset). */
export const WindStreaks: React.FC<{cam: GlobeCam; frame: number; start: number; end: number; color?: string}> = ({cam, frame, start, end, color = '#8fe3ff'}) => {
	if (frame < start || frame > end) return null;
	const t = frame - start;
	const path = geoPath(projectionFor(cam));
	const o = vis(frame, start, end, 10, 10);
	const lines = Array.from({length: 7}, (_, i) => {
		const lat0 = 2 + i * 2.6;
		const pts: LL[] = [];
		for (let k = 0; k <= 20; k++) {
			const u = k / 20;
			pts.push([46 + u * 26, lat0 + u * 7 + Math.sin(u * Math.PI) * 2.5]);
		}
		return path({type: 'LineString', coordinates: pts} as GeoPermissibleObjects) ?? '';
	});
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}} opacity={o}>
			{lines.map((d, i) => (
				<g key={i}>
					<path d={d} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={10} style={{filter: 'blur(4px)'}} />
					<path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeDasharray="60 140" strokeDashoffset={-(t * 9 + i * 37)} opacity={0.85} />
				</g>
			))}
		</svg>
	);
};

/** Cinematic frame: a soft vignette and a faint warm grade at the bottom. */
export const Vignette: React.FC = () => (
	<div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)'}} />
);

/**
 * The finale's summary: the three basilicas in a row along the bottom, springing up one by one as each is named, a
 * name under each, and a thin gold line from each building up to its glowing point on the globe.
 */
export const Triptych: React.FC<{
	cam: GlobeCam;
	frame: number;
	end: number;
	base?: number;
	items: {at: LL; name: string; label: string; sub: string; x: number; width: number; start: number}[];
}> = ({cam, frame, end, base = 1085, items}) => {
	const first = Math.min(...items.map((i) => i.start));
	if (frame < first || frame > end) return null;
	const o = vis(frame, first, end, 4, 10);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			{/* a soft dark band so the row reads over the globe */}
			<div style={{position: 'absolute', left: 0, right: 0, top: base - 380, height: 640, background: 'linear-gradient(180deg, rgba(2,4,10,0) 0%, rgba(2,4,10,.55) 35%, rgba(2,4,10,.62) 62%, rgba(2,4,10,0) 100%)'}} />
			{items.map((it) => {
				if (frame < it.start || !DIMS[it.name]) return null;
				const d = DIMS[it.name];
				const h = (it.width * d[1]) / d[0];
				const t = frame - it.start;
				const s = spring({frame: t, fps: 30, config: {damping: 8, stiffness: 150, mass: 0.75}});
				const sx = 1 + (1 - Math.min(1, s)) * 0.35 - Math.max(0, s - 1) * 0.5;
				const p = globePoint(cam, it.at);
				const top = base - h * Math.min(1, s) - 10;
				const draw = interpolate(t, [4, 16], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
				return (
					<React.Fragment key={it.name}>
						{p.visible ? (
							<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
								<line x1={it.x} y1={top} x2={it.x + (p.x - it.x) * draw} y2={top + (p.y - top) * draw} stroke="rgba(0,0,0,.55)" strokeWidth={6} />
								<line x1={it.x} y1={top} x2={it.x + (p.x - it.x) * draw} y2={top + (p.y - top) * draw} stroke={GOLD} strokeWidth={3.2} style={{filter: `drop-shadow(0 0 6px ${GOLD})`}} />
								<circle cx={p.x} cy={p.y} r={7 * draw} fill="#fff6d8" stroke={GOLD} strokeWidth={2.5} />
							</svg>
						) : null}
						<div style={{position: 'absolute', left: it.x - it.width * 0.55, top: base - it.width * 0.07, width: it.width * 1.1, height: it.width * 0.14, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,210,130,.45) 0%, rgba(255,210,130,0) 70%)'}} />
						<Img
							src={staticFile(`cast/${it.name}.png`)}
							style={{position: 'absolute', left: it.x - it.width / 2, top: base - h, width: it.width, height: h, transformOrigin: '50% 100%', scale: `${sx} ${s}`, filter: 'drop-shadow(0 0 18px rgba(255,210,130,.5)) drop-shadow(0 10px 14px rgba(0,0,0,.6))'}}
						/>
						<div style={{position: 'absolute', left: it.x, top: base + 14, translate: '-50% 0', textAlign: 'center', opacity: interpolate(t, [6, 14], [0, 1], K), whiteSpace: 'nowrap'}}>
							<div style={{fontFamily: sans, fontWeight: 900, fontSize: 40, letterSpacing: 5, color: 'white', textShadow: '0 2px 10px rgba(0,0,0,.95)'}}>{it.label}</div>
							<div style={{height: 2.5, width: 120, margin: '4px auto 4px', background: GOLD, boxShadow: `0 0 8px ${GOLD}`}} />
							<div style={{fontFamily: sans, fontWeight: 800, fontSize: 28, color: GOLD, textShadow: '0 2px 8px rgba(0,0,0,.95)'}}>{it.sub}</div>
						</div>
					</React.Fragment>
				);
			})}
		</div>
	);
};

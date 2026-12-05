import React from 'react';
import {Img, staticFile} from 'remotion';
import {Cam, H, W} from '../lib/camera';

// Plane units: K css px per degree. The camera scales the plane to cam.z px/degree.
const K = 8;
// High-res region mosaic bounds (NASA Blue Marble via GIBS, public domain)
const REGION = {lon0: -12, lon1: 52, lat0: 18, lat1: 48};

/**
 * Satellite map. `parchment` (0..1) turns it into an aged, ink-on-paper Bible-era map:
 * sepia-toned imagery multiplied onto a parchment texture, with a faint graticule and burnt edges.
 */
export const MapLayer: React.FC<{cam: Cam; dim?: number; blur?: number; saturate?: number; parchment?: number}> = ({
	cam,
	dim = 0,
	blur = 0,
	saturate = 1.1,
	parchment = 0,
}) => {
	const s = cam.z / K;
	const p = parchment;
	const sat = saturate * (1 - p) + 0.45 * p;
	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#0b2741'}}>
			<div
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					width: 360 * K,
					height: 180 * K,
					transformOrigin: '0 0',
					transform: `translate(${W / 2 - (cam.lon + 180) * cam.z}px, ${H / 2 - (90 - cam.lat) * cam.z}px) scale(${s})`,
					filter: `sepia(${0.85 * p}) saturate(${sat}) contrast(${1.05 + 0.2 * p}) brightness(${1 + 0.12 * p}) blur(${blur / s}px)`,
				}}
			>
				<Img
					src={staticFile('world.jpg')}
					style={{position: 'absolute', left: 0, top: 0, width: 360 * K, height: 180 * K}}
				/>
				<Img
					src={staticFile('region.jpg')}
					style={{
						position: 'absolute',
						left: (REGION.lon0 + 180) * K,
						top: (90 - REGION.lat1) * K,
						width: (REGION.lon1 - REGION.lon0) * K,
						height: (REGION.lat1 - REGION.lat0) * K,
						// feather the seam between the two mosaics
						maskImage:
							'linear-gradient(to right, transparent 0, black 2%, black 98%, transparent 100%), linear-gradient(to bottom, transparent 0, black 3%, black 97%, transparent 100%)',
						maskComposite: 'intersect',
						WebkitMaskComposite: 'source-in',
					}}
				/>
			</div>
			{p > 0 ? <Parchment cam={cam} p={p} /> : null}
			{/* vignette like the references */}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.35) 100%)',
				}}
			/>
			{dim > 0 ? <div style={{position: 'absolute', inset: 0, backgroundColor: `rgba(5,10,25,${dim})`}} /> : null}
		</div>
	);
};

/** Paper texture (multiplied), brown ink graticule every 5°, burnt edges. */
const Parchment: React.FC<{cam: Cam; p: number}> = ({cam, p}) => {
	const lon0 = cam.lon - W / 2 / cam.z;
	const lon1 = cam.lon + W / 2 / cam.z;
	const lat0 = cam.lat - H / 2 / cam.z;
	const lat1 = cam.lat + H / 2 / cam.z;
	const step = cam.z > 60 ? 1 : 5;
	const lines: React.ReactNode[] = [];
	for (let lo = Math.ceil(lon0 / step) * step; lo <= lon1; lo += step) {
		const x = W / 2 + (lo - cam.lon) * cam.z;
		lines.push(<line key={`x${lo}`} x1={x} y1={0} x2={x} y2={H} />);
	}
	for (let la = Math.ceil(lat0 / step) * step; la <= lat1; la += step) {
		const y = H / 2 - (la - cam.lat) * cam.z;
		lines.push(<line key={`y${la}`} x1={0} y1={y} x2={W} y2={y} />);
	}
	return (
		<>
			{/* lift the dark seas to a faded ink-wash so it reads as an old paper map, not night */}
			<div style={{position: 'absolute', inset: 0, backgroundColor: `rgba(150,118,72,${0.42 * p})`, mixBlendMode: 'screen'}} />
			<Img
				src={staticFile('paper.jpg')}
				style={{position: 'absolute', inset: 0, width: W, height: H, mixBlendMode: 'multiply', opacity: 0.85 * p}}
			/>
			<svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: 0.28 * p}}>
				<g stroke="#5a3a1a" strokeWidth={2} strokeDasharray="10 8">
					{lines}
				</g>
			</svg>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					opacity: p,
					boxShadow: 'inset 0 0 140px 30px rgba(70,38,12,.65)',
				}}
			/>
		</>
	);
};

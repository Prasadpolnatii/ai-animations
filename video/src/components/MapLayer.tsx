import React from 'react';
import {Img, staticFile} from 'remotion';
import {Cam, H, PERSPECTIVE, W} from '../lib/camera';

// Plane units: K css px per degree. The camera scales the plane to cam.z px/degree.
const K = 8;
// High-res region mosaic bounds (NASA Blue Marble via GIBS, public domain)
const REGION = {lon0: -12, lon1: 52, lat0: 18, lat1: 48};
// Sharper Holy Land detail layer (Blue Marble NG, 240 px/degree), used once the camera is close enough to need it
const LEVANT = {lon0: 28, lon1: 38, lat0: 25, lat1: 35};
const LEVANT_FROM_Z = 90;

/**
 * Satellite map (graded NASA Blue Marble, see tools/grade.py). `parchment` (0..1) cross-fades to the baked
 * engraved Bible-era version of the same mosaics: sandy-tan land, muted teal sea, inked coasts and rivers.
 */
export const MapLayer: React.FC<{cam: Cam; dim?: number; blur?: number; parchment?: number}> = ({cam, dim = 0, blur = 0, parchment = 0}) => {
	const s = cam.z / K;
	const p = parchment;
	const tilted = !!(cam.tilt || cam.bank);
	const hz = Math.min(1, (cam.tilt ?? 0) / 35); // haze strength follows the pitch
	const layer = (suffix: string, opacity: number) =>
		opacity <= 0 ? null : (
			<div style={{position: 'absolute', inset: 0, opacity}}>
				<Img src={staticFile(`world${suffix}.jpg`)} style={{position: 'absolute', left: 0, top: 0, width: 360 * K, height: 180 * K}} />
				<Img
					src={staticFile(`region${suffix}.jpg`)}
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
				{cam.z >= LEVANT_FROM_Z ? (
					<Img
						src={staticFile(`levant${suffix}.jpg`)}
						style={{
							position: 'absolute',
							left: (LEVANT.lon0 + 180) * K,
							top: (90 - LEVANT.lat1) * K,
							width: (LEVANT.lon1 - LEVANT.lon0) * K,
							height: (LEVANT.lat1 - LEVANT.lat0) * K,
							// wide feather (1°) so the sharper layer melts into the region mosaic
							maskImage:
								'linear-gradient(to right, transparent 0, black 10%, black 90%, transparent 100%), linear-gradient(to bottom, transparent 0, black 10%, black 90%, transparent 100%)',
							maskComposite: 'intersect',
							WebkitMaskComposite: 'source-in',
						}}
					/>
				) : null}
			</div>
		);
	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: p > 0.5 ? '#6f9aa0' : '#04202c'}}>
			{/* 3D: the map is first clipped to a bounded 4W×3H box around the screen (the full plane is >100k px wide at
			    close zooms, too big to tilt), then that box pitches/rotates about the screen centre, matching
			    project() in lib/camera. Keep tilt ≤ 40° so the box still reaches the top edge. */}
			<div
				style={{
					position: 'absolute',
					left: -1.5 * W,
					top: -H,
					width: 4 * W,
					height: 3 * H,
					overflow: 'hidden',
					transformOrigin: `${2 * W}px ${1.5 * H}px`,
					transform: tilted ? `perspective(${PERSPECTIVE}px) rotateX(${cam.tilt ?? 0}deg) rotateZ(${cam.bank ?? 0}deg)` : undefined,
				}}
			>
				<div
					style={{
						position: 'absolute',
						left: 0,
						top: 0,
						width: 360 * K,
						height: 180 * K,
						transformOrigin: '0 0',
						transform: `translate(${2 * W - (cam.lon + 180) * cam.z}px, ${1.5 * H - (90 - cam.lat) * cam.z}px) scale(${s})`,
						filter: blur > 0 ? `blur(${blur / s}px)` : undefined,
					}}
				>
					{layer('', p < 1 ? 1 : 0)}
					{layer('_parch', p)}
				</div>
			</div>
			{/* horizon haze on tilted shots: aerial perspective, and it hides the far edge of the clipped map */}
			{tilted ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background: `linear-gradient(to bottom, rgba(196,214,228,${0.85 * hz}) 0%, rgba(196,214,228,${0.35 * hz}) 14%, rgba(196,214,228,0) 32%)`,
					}}
				/>
			) : null}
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
			<Img
				src={staticFile('paper.jpg')}
				style={{position: 'absolute', inset: 0, width: W, height: H, mixBlendMode: 'multiply', opacity: 0.45 * p}}
			/>
			<svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: 0.22 * p}}>
				<g stroke="#5a3a1a" strokeWidth={2} strokeDasharray="10 8">
					{lines}
				</g>
			</svg>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					opacity: p,
					boxShadow: 'inset 0 0 120px 20px rgba(70,38,12,.5)',
				}}
			/>
		</>
	);
};

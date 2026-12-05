import React from 'react';
import {Img, staticFile} from 'remotion';
import {Cam, H, W} from '../lib/camera';

// Plane units: K css px per degree. The camera scales the plane to cam.z px/degree.
const K = 8;
// High-res region mosaic bounds (NASA Blue Marble via GIBS, public domain)
const REGION = {lon0: -12, lon1: 52, lat0: 18, lat1: 48};

export const MapLayer: React.FC<{cam: Cam; dim?: number; blur?: number; saturate?: number}> = ({
	cam,
	dim = 0,
	blur = 0,
	saturate = 1.1,
}) => {
	const s = cam.z / K;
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
					filter: `saturate(${saturate}) contrast(1.05) blur(${blur / s}px)`,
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

import React from 'react';
import {useCurrentFrame} from 'remotion';
import {geoGraticule10, geoMercator, geoPath} from 'd3-geo';
import {LAND} from '../geo';
import {C, FONT_HEAD, H, W} from '../theme';

type LonLat = [number, number];
const graticule = geoGraticule10();

export type MapLabel = {text: string; at: LonLat; o: number; color?: string; size?: number; dy?: number; sub?: string};
export type Pin = {at: LonLat; o: number; color?: string};

export const MedMap: React.FC<{
	lon: number;
	lat: number;
	scale: number;
	/** drawn route segments (already walked) */
	routes: {coords: LonLat[]; color: string; dashed?: boolean}[];
	ship?: {at: LonLat; prev: LonLat; o: number; rock: number};
	labels?: MapLabel[];
	pins?: Pin[];
}> = ({lon, lat, scale, routes, ship, labels = [], pins = []}) => {
	const frame = useCurrentFrame();
	const projection = geoMercator()
		.center([lon, lat])
		.scale(scale)
		.translate([W / 2, H * 0.47])
		.clipExtent([
			[-80, -80],
			[W + 80, H + 80],
		]);
	const path = geoPath(projection);

	let shipEl: React.ReactNode = null;
	if (ship && ship.o > 0) {
		const a = projection(ship.at);
		const b = projection(ship.prev);
		if (a && b) {
			const heading = Math.atan2(a[1] - b[1], a[0] - b[0]);
			const flip = Math.cos(heading) < 0 ? -1 : 1;
			const roll = Math.sin(frame / 5) * (4 + ship.rock * 14);
			const bob = Math.sin(frame / 7) * (2 + ship.rock * 6);
			shipEl = (
				<g transform={`translate(${a[0]} ${a[1] + bob})`} opacity={ship.o}>
					<circle r={70} fill="rgba(255,215,120,0.18)" />
					<g transform={`rotate(${roll}) scale(${flip} 1)`}>
						<Ship />
					</g>
				</g>
			);
		}
	}

	return (
		<svg width={W} height={H} style={{position: 'absolute'}}>
			<defs>
				<filter id="gold-glow" x="-20%" y="-20%" width="140%" height="140%">
					<feGaussianBlur stdDeviation="5" result="b" />
					<feMerge>
						<feMergeNode in="b" />
						<feMergeNode in="SourceGraphic" />
					</feMerge>
				</filter>
				<radialGradient id="map-vig" cx="50%" cy="47%" r="75%">
					<stop offset="55%" stopColor="#000" stopOpacity="0" />
					<stop offset="100%" stopColor="#000" stopOpacity="0.8" />
				</radialGradient>
			</defs>
			<rect width={W} height={H} fill={C.sea} />
			<path d={path(graticule) ?? ''} fill="none" stroke={C.seaLine} strokeWidth={2} />
			<path d={path(LAND) ?? ''} fill={C.land} stroke={C.gold} strokeWidth={2.5} strokeLinejoin="round" filter="url(#gold-glow)" />

			{routes.map((r, k) =>
				r.coords.length > 1 ? (
					<g key={k}>
						<path
							d={path({type: 'LineString', coordinates: r.coords}) ?? ''}
							fill="none"
							stroke={r.color}
							strokeWidth={14}
							strokeOpacity={0.25}
							strokeLinecap="round"
						/>
						<path
							d={path({type: 'LineString', coordinates: r.coords}) ?? ''}
							fill="none"
							stroke={r.color}
							strokeWidth={6}
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeDasharray={r.dashed ? '4 16' : undefined}
						/>
					</g>
				) : null,
			)}

			{pins.map((p, k) => {
				const xy = projection(p.at);
				if (!xy || p.o <= 0) return null;
				return (
					<g key={k} transform={`translate(${xy[0]} ${xy[1]})`} opacity={p.o}>
						{[0, 1, 2].map((j) => {
							const t = ((frame / 36 + j / 3) % 1 + 1) % 1;
							return <circle key={j} r={16 + t * 120} fill="none" stroke={p.color ?? C.red} strokeWidth={6 * (1 - t)} opacity={1 - t} />;
						})}
						<g transform={`scale(${p.o})`}>
							<path d="M0,0 C-10,-30 -38,-48 -38,-78 A38,38 0 1 1 38,-78 C38,-48 10,-30 0,0 Z" fill={p.color ?? C.red} stroke="#fff" strokeWidth={5} />
							<circle cy={-80} r={14} fill="#fff" />
						</g>
					</g>
				);
			})}

			{shipEl}

			{labels.map((l, k) => {
				const xy = projection(l.at);
				if (!xy || l.o <= 0) return null;
				return (
					<g key={k} opacity={l.o} style={{fontFamily: FONT_HEAD}}>
						<text
							x={xy[0]}
							y={xy[1] + (l.dy ?? -40)}
							textAnchor="middle"
							fontSize={l.size ?? 50}
							letterSpacing={4}
							fill={l.color ?? '#fff'}
							stroke="#000"
							strokeWidth={7}
							paintOrder="stroke"
						>
							{l.text}
						</text>
						{l.sub && (
							<text
								x={xy[0]}
								y={xy[1] + (l.dy ?? -40) + 40}
								textAnchor="middle"
								fontSize={30}
								letterSpacing={3}
								fill={C.gold}
								stroke="#000"
								strokeWidth={6}
								paintOrder="stroke"
							>
								{l.sub}
							</text>
						)}
					</g>
				);
			})}
			<rect width={W} height={H} fill="url(#map-vig)" />
		</svg>
	);
};

// Small first-century cargo ship, side view, facing right, waterline at y=0.
export const Ship: React.FC<{s?: number}> = ({s = 1}) => (
	<g transform={`scale(${s})`}>
		<path d="M-46,-6 L46,-6 Q40,14 22,16 L-30,16 Q-44,12 -46,-6 Z" fill="#6b4a2b" stroke="#000" strokeWidth={3} />
		<path d="M-50,-12 Q-56,-26 -44,-28" fill="none" stroke="#6b4a2b" strokeWidth={6} strokeLinecap="round" />
		<line x1={0} y1={-6} x2={0} y2={-72} stroke="#3b2a18" strokeWidth={5} />
		<path d="M-30,-66 Q0,-74 30,-66 L26,-20 Q0,-14 -26,-20 Z" fill="#f2e6c9" stroke="#000" strokeWidth={3} />
	</g>
);

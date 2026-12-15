import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Watermark} from '../components/Text';
import {sans, serif} from '../lib/fonts';

/**
 * Thumbnail for the owner's "The Journey of Moses, through a map" reel (1080×1920). Text inside the 3:4 grid band.
 *   npx remotion still Cover-moses-map renders/covers/cover-moses-map.png
 * Background: the reel's own whole-journey frame (public/covers/moses-map-frame.jpg); Moses cut out of the reel's
 * opening (public/covers/moses-cutout.png, BiRefNet). The route is redrawn bold over the reel's faint one; the
 * points below are pixel positions of the reel's own map labels in that frame.
 */
const OUTLINE = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.9)`).join(', ');
const GOLD = '#ffd23f';
type Pt = [number, number];
const ROUTE: Pt[] = [
	[184, 760], // Rameses
	[234, 804],
	[306, 904], // the sea crossing
	[376, 976],
	[414, 1030],
	[504, 1140],
	[572, 1166], // Mount Sinai
	[610, 980],
	[646, 796], // Kadesh
	[700, 900],
	[742, 984],
	[860, 880],
	[925, 740],
	[890, 590], // Mount Nebo
];
/** Catmull-Rom through the points → a smooth SVG path. */
const smooth = (p: Pt[]) => {
	let d = `M${p[0][0]} ${p[0][1]}`;
	for (let i = 0; i < p.length - 1; i++) {
		const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
		const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
		const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
		d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
	}
	return d;
};
const D = smooth(ROUTE);

const Pin: React.FC<{at: Pt; label: string; dx?: number; dy?: number; big?: boolean; color?: string}> = ({at, label, dx = 0, dy = -62, big, color = GOLD}) => (
	<>
		<div style={{position: 'absolute', left: at[0], top: at[1], translate: '-50% -50%', width: big ? 34 : 26, height: big ? 34 : 26, borderRadius: '50%', background: 'white', border: `6px solid ${color}`, boxShadow: `0 0 0 4px rgba(0,0,0,.45), 0 0 26px ${color}`}} />
		<div style={{position: 'absolute', left: at[0] + dx, top: at[1] + dy, translate: '-50% 0', padding: '4px 34px', borderRadius: 30, background: 'radial-gradient(ellipse, rgba(8,8,12,.88) 40%, rgba(8,8,12,0) 75%)', fontFamily: sans, fontWeight: 900, fontSize: big ? 40 : 34, letterSpacing: 2, color: 'white', whiteSpace: 'nowrap', textShadow: `${OUTLINE}, 0 4px 10px rgba(0,0,0,.8)`}}>{label}</div>
	</>
);

export const MosesMapCover: React.FC = () => (
	<AbsoluteFill style={{background: '#07080c', overflow: 'hidden'}}>
		<Img src={staticFile('covers/moses-map-frame.jpg')} style={{position: 'absolute', inset: 0, width: 1080, height: 1920}} />
		{/* the title band: the same map blurred and darkened (hides the reel's own title), fading into the sharp map */}
		<Img
			src={staticFile('covers/moses-map-frame.jpg')}
			style={{position: 'absolute', inset: 0, width: 1080, height: 1920, filter: 'blur(14px) brightness(.4)', maskImage: 'linear-gradient(180deg, #000 0%, #000 27%, transparent 33%)'}}
		/>
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(4,5,10,.7) 0%, rgba(4,5,10,.25) 28%, rgba(4,5,10,0) 36%, rgba(4,5,10,0) 70%, rgba(4,5,10,.7) 86%, rgba(4,5,10,.98) 93%, rgba(4,5,10,1) 100%)'}} />
		{/* warm light from the promised land */}
		<AbsoluteFill style={{background: 'radial-gradient(circle at 83% 31%, rgba(255,210,110,.35) 0%, rgba(255,210,110,0) 22%)', mixBlendMode: 'screen'}} />

		{/* the route of the Exodus, bold and glowing */}
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
			<defs>
				<filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
					<feGaussianBlur stdDeviation="10" />
				</filter>
				<marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse">
					<path d="M0 0 L10 5 L0 10 Z" fill={GOLD} stroke="white" strokeWidth="1" />
				</marker>
			</defs>
			<path d={D} fill="none" stroke={GOLD} strokeWidth={26} strokeOpacity={0.55} filter="url(#glow)" strokeLinecap="round" />
			<path d={D} fill="none" stroke="rgba(0,0,0,.6)" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
			<path d={D} fill="none" stroke={GOLD} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="26 14" markerEnd="url(#arrow)" />
		</svg>
		<Pin at={ROUTE[0]} label="EGYPT" dx={8} dy={-66} big />
		<Pin at={ROUTE[2]} label="RED SEA" dx={-40} dy={20} color="#7fdcff" />
		<Pin at={ROUTE[6]} label="MT SINAI" dx={-20} dy={6} big />
		<Pin at={ROUTE[13]} label="MT NEBO" dx={-6} dy={8} big />

		{/* title */}
		<div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 58, letterSpacing: 3, color: 'white', textTransform: 'uppercase', textShadow: `${OUTLINE}, 0 6px 16px rgba(0,0,0,.6)`}}>
			The journey of
		</div>
		<div style={{position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 176, lineHeight: 1, color: GOLD, letterSpacing: 4, textShadow: `${OUTLINE}, 0 10px 30px rgba(0,0,0,.7)`}}>
			MOSES
		</div>
		<div
			style={{
				position: 'absolute',
				top: 492,
				left: 0,
				right: 0,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 80,
				lineHeight: 1,
				textTransform: 'uppercase',
				color: '#e8242f',
				WebkitTextStroke: '6px white',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 24px rgba(0,0,0,.6)',
				rotate: '-2deg',
			}}
		>
			40 years. One map.
		</div>

		{/* Moses, large in the foreground */}
		<Img src={staticFile('covers/moses-cutout.png')} style={{position: 'absolute', left: -30, bottom: -6, width: 520, height: (520 * 698) / 473, filter: 'drop-shadow(0 0 30px rgba(255,210,130,.45)) drop-shadow(0 18px 24px rgba(0,0,0,.6))'}} />

		{/* bottom hook */}
		<div style={{position: 'absolute', top: 1450, right: 46, textAlign: 'right', fontFamily: sans, fontWeight: 900, lineHeight: 1.08, textShadow: `${OUTLINE}, 0 4px 12px rgba(0,0,0,.7)`}}>
			<div style={{fontSize: 50, color: 'white'}}>FROM SLAVERY</div>
			<div style={{fontSize: 50, color: GOLD}}>TO THE</div>
			<div style={{fontSize: 50, color: GOLD}}>PROMISED LAND</div>
		</div>
		<Watermark />
	</AbsoluteFill>
);

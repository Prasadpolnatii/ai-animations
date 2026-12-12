import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Watermark} from '../components/Text';
import {sans, serif} from '../lib/fonts';

/**
 * Thumbnail for the owner's "The Life of Jesus, through a map" reel (1080×1920), with its view count as social proof.
 * Text stays inside the 3:4 profile-grid band (y 240–1680).
 *   npx remotion still Cover-jesus-map renders/covers/cover-jesus-map.png
 * Background: a frame of the reel itself (every journey drawn on the map), public/covers/jesus-map-frame.jpg.
 */
const OUTLINE = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.9)`).join(', ');

const Eye: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size * 0.62} viewBox="0 0 100 62">
		<path d="M4 31 Q50 -14 96 31 Q50 76 4 31 Z" fill="white" />
		<circle cx={50} cy={31} r={17} fill="#e8242f" />
		<circle cx={50} cy={31} r={8} fill="#1a0306" />
		<circle cx={44} cy={25} r={4} fill="white" />
	</svg>
);

export const JesusMapCover: React.FC = () => (
	<AbsoluteFill style={{background: '#0b0d12', overflow: 'hidden'}}>
		<Img src={staticFile('covers/jesus-map-frame.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.14)', transformOrigin: '50% 30%'}} />
		{/* the title band: the same map, blurred and darkened, fading into the sharp map below */}
		<Img
			src={staticFile('covers/jesus-map-frame.jpg')}
			style={{
				position: 'absolute',
				inset: 0,
				width: '100%',
				height: '100%',
				objectFit: 'cover',
				transform: 'scale(1.14)',
				transformOrigin: '50% 30%',
				filter: 'blur(14px) brightness(.45) saturate(1.1)',
				maskImage: 'linear-gradient(180deg, #000 0%, #000 40%, transparent 52%)',
			}}
		/>
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(4,6,12,.75) 0%, rgba(4,6,12,.35) 34%, rgba(4,6,12,0) 50%, rgba(4,6,12,0) 68%, rgba(4,6,12,.7) 86%, rgba(4,6,12,.95) 100%)'}} />

		{/* 51K VIEWS badge */}
		<div
			style={{
				position: 'absolute',
				top: 255,
				left: '50%',
				translate: '-50% 0',
				display: 'flex',
				alignItems: 'center',
				gap: 18,
				padding: '14px 34px 14px 26px',
				borderRadius: 999,
				background: 'linear-gradient(180deg, #ff3b3b 0%, #c8121c 100%)',
				border: '4px solid white',
				boxShadow: '0 10px 30px rgba(0,0,0,.6), 0 0 40px rgba(255,60,60,.45)',
				rotate: '-3deg',
			}}
		>
			<Eye size={70} />
			<div style={{fontFamily: sans, fontWeight: 900, fontSize: 62, color: 'white', letterSpacing: 1, textShadow: '0 3px 8px rgba(0,0,0,.45)', whiteSpace: 'nowrap'}}>51K VIEWS</div>
		</div>

		{/* title */}
		<div style={{position: 'absolute', top: 410, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 64, letterSpacing: 2, color: 'white', textTransform: 'uppercase', textShadow: `${OUTLINE}, 0 6px 16px rgba(0,0,0,.6)`}}>
			The life of
		</div>
		<div style={{position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 190, lineHeight: 1, color: '#ffd23f', textShadow: `${OUTLINE}, 0 10px 30px rgba(0,0,0,.7)`}}>
			JESUS
		</div>
		<div
			style={{
				position: 'absolute',
				top: 672,
				left: 0,
				right: 0,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 92,
				lineHeight: 1,
				textTransform: 'uppercase',
				color: '#e8242f',
				WebkitTextStroke: '6px white',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 24px rgba(0,0,0,.6)',
				rotate: '-2deg',
			}}
		>
			Through a map
		</div>

		{/* bottom hook */}
		<div style={{position: 'absolute', top: 1520, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 800, fontSize: 46, color: 'white', textShadow: `${OUTLINE}, 0 4px 12px rgba(0,0,0,.7)`}}>
			Where it <span style={{color: '#ffd23f'}}>actually</span> happened
		</div>
		<Watermark />
	</AbsoluteFill>
);

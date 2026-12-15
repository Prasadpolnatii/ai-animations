import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Watermark} from '../components/Text';
import {sans, serif} from '../lib/fonts';

/**
 * Cover for the apostles reel ("Only 1 of the 12 died of old age"), 1080×1920, text inside the 3:4 grid band.
 *   npx remotion still Cover-apostles renders/covers/cover-apostles.png
 * Background: the owner's ap_cover scene (the twelve walking off at dawn, old John looking back).
 */
const OUTLINE = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.9)`).join(', ');

export const ApostlesCover: React.FC = () => (
	<AbsoluteFill style={{background: '#1a1208', overflow: 'hidden'}}>
		<Img src={staticFile('covers/apostles-cover-bg.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.06)', transformOrigin: '0% 0%'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,10,2,.55) 0%, rgba(20,10,2,.25) 30%, rgba(20,10,2,0) 45%, rgba(20,10,2,0) 80%, rgba(20,10,2,.45) 100%)'}} />
		<div style={{position: 'absolute', top: 260, left: 0, right: 0, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 150, lineHeight: 1, color: '#ffd23f', textShadow: `${OUTLINE}, 0 10px 30px rgba(0,0,0,.6)`}}>
			12 Apostles
		</div>
		<div
			style={{
				position: 'absolute',
				top: 440,
				left: 0,
				right: 0,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 88,
				lineHeight: 1.05,
				textTransform: 'uppercase',
				color: '#e8242f',
				WebkitTextStroke: '6px white',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 24px rgba(0,0,0,.5)',
				rotate: '-2deg',
			}}
		>
			Only 1 died
			<br />
			of old age
		</div>
		<div style={{position: 'absolute', top: 680, left: '50%', translate: '-50% 0', padding: '10px 30px', borderRadius: 999, border: '4px solid #e8b94a', background: 'rgba(24,16,6,.85)', fontFamily: sans, fontWeight: 800, fontSize: 42, color: '#f6d27a', whiteSpace: 'nowrap'}}>
			Where did the other 11 go?
		</div>
		<Watermark />
	</AbsoluteFill>
);

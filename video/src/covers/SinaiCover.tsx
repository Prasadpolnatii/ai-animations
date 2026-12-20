import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Watermark} from '../components/Text';
import {sans, serif} from '../lib/fonts';

/**
 * Cover for the Part 4 (Lost in the Bible, part 4: Mount Sinai), 1080×1920, text inside the 3:4 grid band.
 *   npx remotion still Cover-sinai renders/covers/cover-sinai.png
 * Background: the owner's ms_cover scene (a robed figure with a staff below a mountain of fire).
 */
const OUTLINE = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.9)`).join(', ');

export const SinaiCover: React.FC = () => (
	<AbsoluteFill style={{background: '#0c0a08', overflow: 'hidden'}}>
		<Img src={staticFile('cast/ms_cover.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(6,6,10,.75) 0%, rgba(6,6,10,.45) 28%, rgba(6,6,10,0) 45%, rgba(6,6,10,0) 82%, rgba(6,6,10,.5) 100%)'}} />
		<div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 86, lineHeight: 1, whiteSpace: 'nowrap', color: '#ffd23f', textShadow: `${OUTLINE}, 0 10px 30px rgba(0,0,0,.6)`}}>
			God came down in fire
		</div>
		<div
			style={{
				position: 'absolute',
				top: 390,
				left: 0,
				right: 0,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 86,
				lineHeight: 1.05,
				textTransform: 'uppercase',
				color: '#e8242f',
				WebkitTextStroke: '6px white',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 24px rgba(0,0,0,.5)',
				rotate: '-2deg',
			}}
		>
			which mountain?
		</div>
		<div style={{position: 'absolute', top: 630, left: '50%', translate: '-50% 0', padding: '10px 30px', borderRadius: 999, border: '4px solid #e8b94a', background: 'rgba(24,16,6,.85)', fontFamily: sans, fontWeight: 800, fontSize: 42, color: '#f6d27a', whiteSpace: 'nowrap'}}>
			4 theories · Lost in the Bible #4
		</div>
		<Watermark />
	</AbsoluteFill>
);

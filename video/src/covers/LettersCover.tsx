import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Watermark} from '../components/Text';
import {sans, serif} from '../lib/fonts';

/**
 * Cover for the letters reel ("Most of the New Testament is mail"), 1080×1920, text inside the 3:4 grid band.
 *   npx remotion still Cover-letters renders/covers/cover-letters.png
 * Background: the owner's pl_cover_letters scene (Paul writing; letters flying out over the Mediterranean).
 */
const OUTLINE = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.9)`).join(', ');

export const LettersCover: React.FC = () => (
	<AbsoluteFill style={{background: '#050b1c', overflow: 'hidden'}}>
		<Img src={staticFile('covers/letters-cover-bg.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.1)', transformOrigin: '0% 0%'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(2,6,20,.35) 0%, rgba(2,6,20,0) 40%, rgba(2,6,20,0) 75%, rgba(2,6,20,.55) 100%)'}} />
		<div style={{position: 'absolute', top: 270, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 60, letterSpacing: 2, textTransform: 'uppercase', color: 'white', textShadow: `${OUTLINE}, 0 6px 16px rgba(0,0,0,.6)`}}>
			Most of the
		</div>
		<div style={{position: 'absolute', top: 335, left: 0, right: 0, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 112, lineHeight: 1, color: '#ffd23f', textShadow: `${OUTLINE}, 0 10px 30px rgba(0,0,0,.7)`}}>
			New Testament
		</div>
		<div
			style={{
				position: 'absolute',
				top: 470,
				left: 0,
				right: 0,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 150,
				lineHeight: 1,
				textTransform: 'uppercase',
				color: '#e8242f',
				WebkitTextStroke: '7px white',
				paintOrder: 'stroke fill',
				textShadow: '0 12px 28px rgba(0,0,0,.6)',
				rotate: '-3deg',
			}}
		>
			is mail
		</div>
		<div style={{position: 'absolute', top: 660, left: '50%', translate: '-50% 0', padding: '10px 30px', borderRadius: 999, border: '4px solid #e8b94a', background: 'rgba(24,16,6,.82)', fontFamily: sans, fontWeight: 800, fontSize: 40, color: '#f6d27a', whiteSpace: 'nowrap'}}>
			21 of its 27 books are letters
		</div>
		<Watermark />
	</AbsoluteFill>
);

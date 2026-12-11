import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Watermark} from '../components/Text';
import {sans} from '../lib/fonts';

/**
 * Cover / thumbnail for the "Only three churches stand over an apostle's tomb" reel (1080×1920; text inside the 3:4
 * profile-grid band, y 240–1680).
 *   npx remotion still Cover-thomas renders/covers/cover-thomas.png  [--scale=2 for 4K]
 * The owner's scene (Thomas looking at San Thome Basilica at dusk), the hook as the title, and the three places.
 */
const OUTLINE = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.9)`).join(', ');

const Chip: React.FC<{text: string; left: number}> = ({text, left}) => (
	<div style={{position: 'absolute', top: 1580, left, translate: '-50% 0', padding: '8px 20px', borderRadius: 999, border: '4px solid #e8b94a', background: 'rgba(24,16,6,.82)', fontFamily: sans, fontWeight: 800, fontSize: 34, color: "#f6d27a", whiteSpace: 'nowrap'}}>{text}</div>
);

export const ThomasCover: React.FC = () => (
	<AbsoluteFill style={{background: '#050b1c', overflow: 'hidden'}}>
		<Img src={staticFile('cast/th_cover_thomas.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(2,6,20,.6) 0%, rgba(2,6,20,0) 40%, rgba(2,6,20,0) 72%, rgba(2,6,20,.6) 100%)'}} />
		<div style={{position: 'absolute', top: 270, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 70, textTransform: 'uppercase', color: 'white', textShadow: `${OUTLINE}, 0 6px 16px rgba(0,0,0,.6)`}}>
			Only <span style={{color: '#ffd23f', fontSize: 150, verticalAlign: 'middle'}}>3</span> churches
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
				fontSize: 96,
				lineHeight: 1.04,
				letterSpacing: -1,
				textTransform: 'uppercase',
				color: '#e8242f',
				WebkitTextStroke: '6px white',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 24px rgba(0,0,0,.6)',
				rotate: '-2deg',
			}}
		>
			Over an
			<br />
			apostle's tomb
		</div>
		<Chip text="ROME" left={565} />
		<Chip text="SPAIN" left={760} />
		<Chip text="INDIA" left={950} />
		<Watermark />
	</AbsoluteFill>
);

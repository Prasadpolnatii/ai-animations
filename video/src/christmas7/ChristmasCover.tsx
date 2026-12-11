import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {CalendarPage} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {sans} from '../lib/fonts';

/**
 * Cover / thumbnail for the Christmas-on-January-7 reel (1080×1920; text inside the 3:4 profile-grid band, y 240–1680).
 *   npx remotion still Cover-christmas7 renders/covers/cover-christmas7.png  [--scale=2 for 4K]
 * The owner's Orthodox Christmas night scene, the hook as the title, and a JAN 7 calendar.
 */
const OUTLINE = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.9)`).join(', ');

export const ChristmasCover: React.FC = () => (
	<AbsoluteFill style={{background: '#050b1c', overflow: 'hidden'}}>
		<Img src={staticFile('cast/cover_christmas7.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(2,6,20,.55) 0%, rgba(2,6,20,0) 38%, rgba(2,6,20,0) 70%, rgba(2,6,20,.55) 100%)'}} />
		<div style={{position: 'absolute', top: 270, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 66, textTransform: 'uppercase', color: 'white', textShadow: `${OUTLINE}, 0 6px 16px rgba(0,0,0,.6)`}}>
			<span style={{color: '#ffd23f'}}>250 million</span> Christians
		</div>
		<div
			style={{
				position: 'absolute',
				top: 370,
				left: 0,
				right: 0,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 118,
				lineHeight: 1.02,
				letterSpacing: -1,
				textTransform: 'uppercase',
				color: '#e8242f',
				WebkitTextStroke: '6px white',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 24px rgba(0,0,0,.6)',
				rotate: '-2deg',
			}}
		>
			Christmas on
			<br />
			January 7
		</div>
		<CalendarPage month="JAN" day="7" x={820} y={1420} width={290} frame={60} start={0} end={1e9} rotate={6} />
		<div style={{position: 'absolute', top: 1555, left: 250, translate: '-50% 0', padding: '10px 26px', borderRadius: 999, border: '4px solid #e8b94a', background: 'rgba(24,16,6,.82)', fontFamily: sans, fontWeight: 800, fontSize: 40, color: '#f6d27a', whiteSpace: 'nowrap'}}>
			Why?
		</div>
		<Watermark />
	</AbsoluteFill>
);

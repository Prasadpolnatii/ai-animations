import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Watermark} from '../components/Text';
import {sans, serif} from '../lib/fonts';
import {condensed} from '../components/DocFx';

/**
 * Cover for Eden A (reference style), 1080×1920.
 *   npx remotion still Cover-edenA renders/covers/cover-edenA.png
 * Background: the owner's ea_cover (four rivers meeting at a garden by the sea, seen from above at dawn).
 */
export const EdenACover: React.FC = () => (
	<AbsoluteFill style={{background: '#06080c', overflow: 'hidden'}}>
		<Img src={staticFile('cast/ea_cover.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(4,6,10,.82) 0%, rgba(4,6,10,.5) 30%, rgba(4,6,10,0) 46%, rgba(4,6,10,0) 82%, rgba(4,6,10,.5) 100%)'}} />
		<div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center'}}>
			<div style={{fontFamily: sans, fontWeight: 900, fontSize: 52, letterSpacing: 4, color: 'white', textShadow: '0 3px 14px rgba(0,0,0,.9)'}}>THE BIBLE GIVES</div>
			<div style={{fontFamily: serif, fontWeight: 900, fontSize: 132, lineHeight: 1.02, color: '#f2c46b', textShadow: '0 6px 26px rgba(0,0,0,.9)'}}>
				Directions
				<br />
				to Eden
			</div>
			<div style={{width: 150, height: 4, background: '#f2c46b', margin: '26px auto 18px'}} />
			<div style={{fontFamily: condensed, fontWeight: 700, fontSize: 64, letterSpacing: 2, color: 'white', textShadow: '0 4px 16px rgba(0,0,0,.9)'}}>WHERE DO THEY LEAD?</div>
		</div>
		<Watermark />
	</AbsoluteFill>
);

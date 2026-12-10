import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {CAPTIONS} from '../timeline';
import {C, FONT_HEAD, FONT_UI} from '../theme';

type Word = {w: string; tone: 'plain' | 'hi' | 'bad'};

// *word* = yellow highlight, !word! = red. A highlight can span several words: "*NOT ONE LIFE*".
const parseSpans = (text: string): Word[] => {
	const out: Word[] = [];
	let tone: Word['tone'] = 'plain';
	for (const raw of text.split(' ')) {
		let w = raw;
		let t: Word['tone'] = tone;
		if (w.startsWith('*')) {
			t = 'hi';
			w = w.slice(1);
		} else if (w.startsWith('!')) {
			t = 'bad';
			w = w.slice(1);
		}
		let close = false;
		if (/[*!][.,…]?$/.test(w)) {
			close = true;
			w = w.replace(/[*!]([.,…]?)$/, '$1');
		}
		out.push({w, tone: t});
		tone = close ? 'plain' : t;
	}
	return out;
};

export const Captions: React.FC = () => {
	const frame = useCurrentFrame();
	const cue = CAPTIONS.find((c) => frame >= c.from && frame < c.to);
	if (!cue) return null;
	const local = frame - cue.from;
	const words = parseSpans(cue.text);
	const outro = interpolate(frame, [cue.to - 6, cue.to], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 300, flexDirection: 'column'}}>
			<div
				style={{
					width: 920,
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'center',
					gap: '0 22px',
					opacity: outro,
					translate: `0px ${interpolate(outro, [0, 1], [-30, 0])}px`,
				}}
			>
				{words.map((word, k) => {
					const start = k * 3;
					const p = interpolate(local, [start, start + 8], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
						easing: Easing.bezier(0.34, 1.56, 0.64, 1),
					});
					const color = word.tone === 'hi' ? C.yellow : word.tone === 'bad' ? C.red : C.text;
					return (
						<span
							key={k}
							style={{
								fontFamily: FONT_HEAD,
								fontSize: word.tone === 'plain' ? 92 : 104,
								lineHeight: 1.12,
								color,
								opacity: interpolate(p, [0, 0.4], [0, 1], {extrapolateRight: 'clamp'}),
								scale: interpolate(p, [0, 1], [0.4, 1]),
								translate: `0px ${interpolate(p, [0, 1], [40, 0])}px`,
								display: 'inline-block',
								WebkitTextStroke: '10px #000',
								paintOrder: 'stroke fill',
								textShadow: '0 8px 0 rgba(0,0,0,0.6), 0 0 30px rgba(0,0,0,0.6)',
								rotate: word.tone === 'bad' ? `${Math.sin(local / 2) * 2}deg` : '0deg',
							}}
						>
							{word.w}
						</span>
					);
				})}
			</div>
			{cue.ref && (
				<div
					style={{
						marginTop: 18,
						fontFamily: FONT_UI,
						fontWeight: 800,
						fontSize: 34,
						letterSpacing: 6,
						color: '#000',
						background: C.gold,
						padding: '6px 22px',
						borderRadius: 10,
						opacity: outro * interpolate(local, [6, 14], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
					}}
				>
					{cue.ref}
				</div>
			)}
		</AbsoluteFill>
	);
};

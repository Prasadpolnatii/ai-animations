import React from 'react';
import {interpolate} from 'remotion';
import {FONT_HEAD, FONT_UI} from '../theme';

type Item = {label: string; value: string; unit?: string; color: string};

/** Big numeric readouts pinned to the top of the frame. */
export const CounterBadge: React.FC<{o: number; items: Item[]}> = ({o, items}) => {
	if (o <= 0) return null;
	return (
		<div
			style={{
				position: 'absolute',
				top: 140,
				width: '100%',
				display: 'flex',
				justifyContent: 'center',
				gap: 70,
				opacity: o,
				scale: interpolate(o, [0, 1], [0.7, 1]),
			}}
		>
			{items.map((it) => (
				<div key={it.label} style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
					<div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 28, letterSpacing: 8, color: '#b9c7d6', textShadow: '0 2px 0 #000'}}>
						{it.label}
					</div>
					<div
						style={{
							fontFamily: FONT_HEAD,
							fontSize: 130,
							lineHeight: 1,
							color: it.color,
							fontVariantNumeric: 'tabular-nums',
							textShadow: '0 6px 0 #000, 0 0 40px rgba(0,0,0,0.6)',
						}}
					>
						{it.value}
						{it.unit && <span style={{fontSize: 44, marginLeft: 10}}>{it.unit}</span>}
					</div>
				</div>
			))}
		</div>
	);
};

import React from 'react';
import {Easing, interpolate} from 'remotion';
import {pop} from '../lib/anim';
import {fr, CaptionChunk} from '../lib/timing';
import {sans, serif} from '../lib/fonts';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Huge serif word that swoops in with 3D perspective and settles (reference: "United Kingdom", "1493"). */
export const SerifSlam: React.FC<{text: string; frame: number; start: number; end: number; y?: number; size?: number}> = ({
	text,
	frame,
	start,
	end,
	y = 760,
	size = 190,
}) => {
	if (frame < start || frame > end) return null;
	const k = interpolate(frame, [start, start + 12], [0, 1], {...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1)});
	const o = interpolate(frame, [start, start + 3, end - 6, end], [0, 1, 1, 0], clamp);
	// Never let the swoop grow wider than the frame: cap the starting magnification so the
	// whole word stays readable from its first frame (perspective 900 → z gives 900/(900-z)).
	const fit = Math.min(1, 1000 / (text.length * size * 0.55));
	const mag = Math.max(1.05, Math.min(2.25, 1000 / (text.length * size * 0.55)));
	const z0 = 900 * (1 - 1 / mag);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: y, perspective: 900, display: 'flex', justifyContent: 'center'}}>
			<div
				style={{
					fontFamily: serif,
					fontWeight: 900,
					fontSize: size * fit,
					color: '#fff8ec',
					opacity: o,
					whiteSpace: 'nowrap',
					letterSpacing: -2,
					textShadow: '0 10px 30px rgba(0,0,0,.55), 0 2px 0 rgba(0,0,0,.35)',
					transform: `translateZ(${(1 - k) * z0}px) rotateX(${(1 - k) * 50}deg) rotateY(${(1 - k) * -12}deg)`,
				}}
			>
				{text}
			</div>
		</div>
	);
};

/** Bold sans word with coloured glow that slams in tilted (reference: "Unpredictable"). */
export const GlowSlam: React.FC<{
	text: string;
	sub?: string;
	frame: number;
	start: number;
	end: number;
	color?: string;
	y?: number;
	size?: number;
	rotate?: number;
}> = ({text, sub, frame, start, end, color = '#ff3b30', y = 820, size = 150, rotate = -4}) => {
	if (frame < start || frame > end) return null;
	// fit the settled word inside the frame, and cap the slam-in so it never overflows
	const w = text.length * size * 0.68;
	const fit = Math.min(1, 980 / w);
	const s0 = Math.max(1.15, Math.min(2.4, 1000 / (w * fit)));
	const s = fit * interpolate(frame, [start, start + 4, start + 7], [s0, 0.92, 1], clamp);
	const o = interpolate(frame, [start, start + 2, end - 5, end], [0, 1, 1, 0], clamp);
	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				top: y,
				textAlign: 'center',
				opacity: o,
				scale: String(s),
				rotate: `${rotate}deg`,
				fontFamily: sans,
				fontWeight: 900,
				fontSize: size,
				lineHeight: 1,
				color: 'white',
				textTransform: 'uppercase',
				letterSpacing: -2,
				textShadow: `0 0 20px ${color}, 0 0 50px ${color}, 0 0 90px ${color}, 0 6px 0 rgba(0,0,0,.35)`,
			}}
		>
			{text}
			{sub ? (
				<div style={{fontSize: size * 0.42, color: '#ffd35c', marginTop: 10, textShadow: '0 4px 14px rgba(0,0,0,.8)'}}>{sub}</div>
			) : null}
		</div>
	);
};

/** Small white 1–3 word captions at ~70 % frame height (reference spec). */
/** `scrim` (0..1) adds a soft dark band behind the words, e.g. while a bright cloud wipe passes. */
export const Captions: React.FC<{chunks: CaptionChunk[]; frame: number; scrim?: number}> = ({chunks, frame, scrim = 0}) => {
	const c = chunks.find((x) => frame >= fr(x.s) && frame < fr(x.e));
	if (!c) return null;
	const local = frame - fr(c.s);
	return (
		<div
			style={{
				position: 'absolute',
				left: 80,
				right: 80,
				top: 1330,
				isolation: 'isolate',
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 700,
				fontSize: 48,
				color: 'white',
				opacity: interpolate(local, [0, 2], [0, 1], clamp),
				translate: `0 ${interpolate(local, [0, 3], [8, 0], clamp)}px`,
				// thin dark outline (8 offsets) + soft drop shadow: readable on bright clouds and desert alike
				textShadow: [
					...[[2, 0], [-2, 0], [0, 2], [0, -2], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.85)`),
					'0 3px 10px rgba(0,0,0,.9)',
					'0 0 22px rgba(0,0,0,.55)',
				].join(', '),
			}}
		>
			{scrim > 0 ? (
				<div
					style={{
						position: 'absolute',
						left: -60,
						right: -60,
						top: -40,
						bottom: -40,
						zIndex: -1,
						opacity: scrim,
						background: 'radial-gradient(closest-side, rgba(0,0,0,.55), rgba(0,0,0,0))',
					}}
				/>
			) : null}
			{c.text}
		</div>
	);
};

/**
 * Subtle channel handle on every frame. `corner` (default, older reels): bottom-right.
 * `safe`: centred above the bottom caption area and clear of the right-hand button column on Reels / Shorts / TikTok.
 */
export const Watermark: React.FC<{text?: string; placement?: 'corner' | 'safe'}> = ({text = '@calledtoserve', placement = 'corner'}) => (
	<div
		style={{
			position: 'absolute',
			...(placement === 'safe' ? {left: 0, right: 0, bottom: 430, textAlign: 'center' as const} : {right: 40, bottom: 64}),
			fontFamily: sans,
			fontWeight: 800,
			fontSize: placement === 'safe' ? 32 : 34,
			letterSpacing: 0.5,
			color: 'rgba(255,255,255,.72)',
			// a dark halo so it stays readable over bright desert and sand
			textShadow: '0 0 6px rgba(0,0,0,.9), 0 0 14px rgba(0,0,0,.65), 0 2px 4px rgba(0,0,0,.9)',
		}}
	>
		{text}
	</div>
);

/** Gold scripture-reference pill (our own trust element). */
export const VerseBadge: React.FC<{text: string; frame: number; start: number; end: number}> = ({text, frame, start, end}) => {
	if (frame < start || frame > end) return null;
	const o = interpolate(frame, [start, start + 4, end - 5, end], [0, 1, 1, 0], clamp);
	return (
		<div style={{position: 'absolute', top: 210, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o}}>
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					gap: 14,
					padding: '12px 28px',
					borderRadius: 60,
					background: 'rgba(24,16,6,.78)',
					border: '3px solid #e8b94a',
					color: '#f6d27a',
					fontFamily: sans,
					fontWeight: 800,
					fontSize: 44,
					scale: String(pop(frame, start, 8)),
					boxShadow: '0 8px 24px rgba(0,0,0,.45)',
				}}
			>
				<svg width={44} height={36} viewBox="0 0 44 36">
					<path d="M22 6 C16 2 8 2 2 4 V32 C8 30 16 30 22 34 C28 30 36 30 42 32 V4 C36 2 28 2 22 6Z" fill="none" stroke="#f6d27a" strokeWidth={3.5} strokeLinejoin="round" />
					<path d="M22 6 V34" stroke="#f6d27a" strokeWidth={3} />
				</svg>
				{text}
			</div>
		</div>
	);
};

/** Comic speech bubble with a tail pointing down-left or down-right. */
export const SpeechBubble: React.FC<{
	text: string;
	x: number;
	y: number;
	frame: number;
	start: number;
	end: number;
	tail?: 'left' | 'right';
	shout?: boolean;
	width?: number;
}> = ({text, x, y, frame, start, end, tail = 'left', shout, width = 560}) => {
	if (frame < start || frame > end) return null;
	const o = interpolate(frame, [end - 4, end], [1, 0], clamp);
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				width,
				translate: '-50% -100%',
				scale: String(pop(frame, start, 7)),
				transformOrigin: tail === 'left' ? '20% 120%' : '80% 120%',
				opacity: o,
			}}
		>
			<div
				style={{
					background: shout ? '#fff3c4' : 'white',
					border: '6px solid #1f1611',
					borderRadius: shout ? 18 : 48,
					padding: '22px 30px',
					fontFamily: sans,
					fontWeight: 900,
					fontSize: shout ? 58 : 48,
					lineHeight: 1.1,
					color: '#1f1611',
					textAlign: 'center',
					boxShadow: '0 10px 0 rgba(0,0,0,.25)',
				}}
			>
				{text}
			</div>
			<svg
				width={70}
				height={60}
				viewBox="0 0 70 60"
				style={{position: 'absolute', bottom: -52, left: tail === 'left' ? '18%' : undefined, right: tail === 'right' ? '18%' : undefined}}
			>
				<path d={tail === 'left' ? 'M10 0 L20 56 L55 0' : 'M15 0 L50 56 L60 0'} fill={shout ? '#fff3c4' : 'white'} stroke="#1f1611" strokeWidth={6} strokeLinejoin="round" />
				<rect x={0} y={0} width={70} height={7} fill={shout ? '#fff3c4' : 'white'} />
			</svg>
		</div>
	);
};

import React from 'react';
import {Sequence, interpolate, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {BOLTS, CAPTIONS, T, TOTAL, V} from './timeline';
import {HOOK_BEATS, HOOK_BOLTS} from './scenes/HookScene';
import {MATH_BEATS} from './scenes/MathScene';

type Sfx = 'whoosh' | 'boom' | 'riser' | 'pop' | 'tick' | 'thunder' | 'creak' | 'chime' | 'glitch';
type Hit = {at: number; sfx: Sfx; vol: number};

const v = (f: number) => T.voyage.from + f;
const m = (f: number) => T.math.from + f;
const range = (from: number, to: number, step: number, sfx: Sfx, vol: number): Hit[] =>
	Array.from({length: Math.floor((to - from) / step)}, (_, k) => ({at: Math.round(from + k * step), sfx, vol}));

const HITS: Hit[] = [
	// HOOK — thunder on frame 0 so the scroll stops
	...HOOK_BOLTS.map((b, k) => ({at: b, sfx: 'thunder' as Sfx, vol: [1, 0.8, 0.6][k]})),
	{at: HOOK_BEATS.people, sfx: 'pop', vol: 0.6},
	{at: HOOK_BEATS.days, sfx: 'pop', vol: 0.6},
	{at: 20, sfx: 'creak', vol: 0.7},
	{at: HOOK_BEATS.zero, sfx: 'boom', vol: 1},
	{at: HOOK_BEATS.zero, sfx: 'glitch', vol: 0.4},
	{at: HOOK_BEATS.bible, sfx: 'chime', vol: 0.8},
	{at: 106, sfx: 'whoosh', vol: 0.9},

	// VOYAGE — calm sailing
	{at: v(14), sfx: 'pop', vol: 0.6},
	{at: v(60), sfx: 'creak', vol: 0.5},
	{at: v(150), sfx: 'creak', vol: 0.5},
	{at: v(V.ignore - 5), sfx: 'riser', vol: 0.8},
	// storm
	...BOLTS.map((b) => ({at: v(b), sfx: 'thunder' as Sfx, vol: 0.85})),
	{at: v(V.storm), sfx: 'boom', vol: 0.9},
	{at: v(V.leg2End), sfx: 'pop', vol: 0.5},
	{at: v(400), sfx: 'creak', vol: 0.8},
	{at: v(480), sfx: 'creak', vol: 0.8},
	{at: v(560), sfx: 'creak', vol: 0.8},
	// one tick per day of the drift
	...range(v(V.drift), v(V.driftEnd), (V.driftEnd - V.drift) / 14, 'tick', 0.7),
	// landfall
	{at: v(V.land - 10), sfx: 'whoosh', vol: 0.9},
	{at: v(V.land), sfx: 'boom', vol: 0.9},
	{at: v(V.land + 20), sfx: 'pop', vol: 0.7},
	{at: v(V.land + 25), sfx: 'chime', vol: 0.6},
	...range(v(V.all276), v(V.all276 + 50), 3, 'tick', 0.4),
	{at: v(V.all276 + 50), sfx: 'chime', vol: 0.7},

	// MATH
	{at: m(0), sfx: 'whoosh', vol: 0.7},
	{at: m(MATH_BEATS.miles), sfx: 'pop', vol: 0.7},
	{at: m(MATH_BEATS.rate), sfx: 'pop', vol: 0.7},
	{at: m(MATH_BEATS.result - 60), sfx: 'riser', vol: 0.6},
	{at: m(MATH_BEATS.result), sfx: 'boom', vol: 0.8},
	...range(m(MATH_BEATS.result), m(MATH_BEATS.result + 20), 2, 'tick', 0.4),
	{at: m(MATH_BEATS.bible), sfx: 'pop', vol: 0.7},
	{at: m(MATH_BEATS.match), sfx: 'chime', vol: 0.9},

	// TODAY + CTA
	{at: T.today.from, sfx: 'whoosh', vol: 0.6},
	{at: T.today.from + 22, sfx: 'pop', vol: 0.7},
	{at: T.cta.from, sfx: 'whoosh', vol: 0.8},
	{at: T.cta.from + 10, sfx: 'pop', vol: 0.6},
	{at: T.cta.from + 22, sfx: 'chime', vol: 0.6},

	// a soft pop on every caption so text "lands"
	...CAPTIONS.map((c) => ({at: c.from, sfx: 'pop' as Sfx, vol: 0.25})),
];

const LEN: Record<Sfx, number> = {whoosh: 27, boom: 66, riser: 60, pop: 6, tick: 2, thunder: 120, creak: 42, chime: 75, glitch: 14};

// Rain + wind bed: over the hook, then again when Euroclydon hits, gone by landfall.
const STORM_FROM = v(V.ignore + 20);
const STORM_TO = v(V.land + 20);

export const SoundTrack: React.FC = () => (
	<>
		<Sequence name="Music bed" from={0} durationInFrames={TOTAL} layout="none">
			<Audio
				src={staticFile('sfx/music.wav')}
				volume={(f) =>
					interpolate(f, [0, 110, 130, TOTAL - 45, TOTAL], [0.12, 0.12, 0.34, 0.34, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					})
				}
			/>
		</Sequence>
		<Sequence name="Storm (hook)" from={0} durationInFrames={125} layout="none">
			<Audio src={staticFile('sfx/storm.wav')} volume={(f) => interpolate(f, [0, 100, 125], [0.9, 0.9, 0], {extrapolateRight: 'clamp'})} />
		</Sequence>
		<Sequence name="Storm (voyage)" from={STORM_FROM} durationInFrames={STORM_TO - STORM_FROM} layout="none">
			<Audio
				src={staticFile('sfx/storm.wav')}
				volume={(f) =>
					interpolate(f, [0, 40, STORM_TO - STORM_FROM - 40, STORM_TO - STORM_FROM], [0, 0.85, 0.85, 0], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					})
				}
			/>
		</Sequence>
		{HITS.map((h, k) => (
			<Sequence key={k} name={h.sfx} from={h.at} durationInFrames={LEN[h.sfx] + 2} layout="none">
				<Audio src={staticFile(`sfx/${h.sfx}.wav`)} volume={h.vol} />
			</Sequence>
		))}
	</>
);

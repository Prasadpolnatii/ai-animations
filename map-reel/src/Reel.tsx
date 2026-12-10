import React from 'react';
import {AbsoluteFill, Sequence, interpolate, useCurrentFrame} from 'remotion';
import {Captions} from './components/Captions';
import {CtaScene} from './scenes/CtaScene';
import {HookScene} from './scenes/HookScene';
import {MathScene} from './scenes/MathScene';
import {TodayScene} from './scenes/TodayScene';
import {VoyageScene} from './scenes/VoyageScene';
import {SoundTrack} from './SoundTrack';
import {T, TOTAL} from './timeline';
import {C} from './theme';

const Progress: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<div style={{position: 'absolute', top: 0, left: 0, height: 10, width: '100%', background: 'rgba(255,255,255,0.15)'}}>
			<div style={{height: '100%', width: `${interpolate(f, [0, TOTAL], [0, 100])}%`, background: C.gold}} />
		</div>
	);
};

export const Reel: React.FC = () => (
	<AbsoluteFill style={{backgroundColor: C.bg}}>
		<Sequence name="Hook" from={T.hook.from} durationInFrames={T.hook.dur}>
			<HookScene />
		</Sequence>
		<Sequence name="Voyage map" from={T.voyage.from} durationInFrames={T.voyage.dur}>
			<VoyageScene />
		</Sequence>
		<Sequence name="Drift math" from={T.math.from} durationInFrames={T.math.dur}>
			<MathScene />
		</Sequence>
		<Sequence name="Malta today" from={T.today.from} durationInFrames={T.today.dur}>
			<TodayScene />
		</Sequence>
		<Sequence name="CTA" from={T.cta.from} durationInFrames={T.cta.dur}>
			<CtaScene />
		</Sequence>
		<Captions />
		<Progress />
		<SoundTrack />
	</AbsoluteFill>
);

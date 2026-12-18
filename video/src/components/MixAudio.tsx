// Audio for a reel under the mixing standard (src/lib/sfxMix.ts, CLAUDE.md "Audio mixing rules").
// stem='all' is a Studio preview only (music gets a flat -7 dB stand-in for the voice duck); final audio is always
// rendered as stems and mixed by tools/mix_stems.py, then gated by tools/audio_audit.py.
import React from 'react';
import {Audio} from '@remotion/media';
import {Sequence, staticFile} from 'remotion';
import {fr} from '../lib/timing';
import {Clip, clipGain, Stem, stemHas} from '../lib/sfxMix';

export const MixAudio: React.FC<{
	clips: Clip[];
	stem: Stem;
	voice: string; // staticFile path of vo.wav (loudnorm I=-16)
	music?: string; // staticFile path of the cut music bed; levelled by mix_stems.py
	sfxDir?: string;
}> = ({clips, stem, voice, music, sfxDir = 'sfx/lufs20'}) => (
	<>
		{(stem === 'all' || stem === 'voice') && <Audio src={staticFile(voice)} />}
		{music && (stem === 'all' || stem === 'music') && <Audio src={staticFile(music)} volume={stem === 'all' ? 0.2 : 1} />}
		{clips.map((c, i) => {
			if (!stemHas(stem, c.role)) return null;
			const from = fr(c.start);
			const len = Math.max(1, fr(c.end) - from);
			const at = Math.max(0, from);
			return (
				<Sequence key={i} from={at} durationInFrames={len - (at - from)} layout="none">
					<Audio src={staticFile(`${sfxDir}/${c.n}.wav`)} trimBefore={from < 0 ? -from : undefined} volume={(f) => clipGain(c, ((at + f) / 30) * 1000)} />
				</Sequence>
			);
		})}
	</>
);

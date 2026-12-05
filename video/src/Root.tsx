import {Composition} from 'remotion';
import {DURATION_MS, JonahReel} from './jonah/JonahReel';
import {CastSheet} from './CastSheet';

export const RemotionRoot: React.FC = () => {
	return (
		<>
			<Composition
				id="JonahReel"
				component={JonahReel}
				durationInFrames={Math.round((DURATION_MS / 1000) * 30)}
				fps={30}
				width={1080}
				height={1920}
			/>
			{/* npx remotion still CastSheet out/cast-sheet.png — check your artwork slots */}
			<Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
		</>
	);
};

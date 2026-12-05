import {Composition} from 'remotion';
import {DURATION_MS, JonahReel} from './jonah/JonahReel';

export const RemotionRoot: React.FC = () => {
	return (
		<Composition
			id="JonahReel"
			component={JonahReel}
			durationInFrames={Math.round((DURATION_MS / 1000) * 30)}
			fps={30}
			width={1080}
			height={1920}
		/>
	);
};

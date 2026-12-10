import {Composition, Folder} from 'remotion';
import {Reel} from './Reel';
import {HookScene} from './scenes/HookScene';
import {VoyageScene} from './scenes/VoyageScene';
import {MathScene} from './scenes/MathScene';
import {TodayScene} from './scenes/TodayScene';
import {T, TOTAL} from './timeline';
import {FPS, H, W} from './theme';

export const MyComposition = () => {
	return (
		<>
			<Composition id="PaulShipwreckReel" component={Reel} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
			<Folder name="Scenes">
				<Composition id="Hook" component={HookScene} durationInFrames={T.hook.dur} fps={FPS} width={W} height={H} />
				<Composition id="Voyage" component={VoyageScene} durationInFrames={T.voyage.dur} fps={FPS} width={W} height={H} />
				<Composition id="DriftMath" component={MathScene} durationInFrames={T.math.dur} fps={FPS} width={W} height={H} />
				<Composition id="MaltaToday" component={TodayScene} durationInFrames={T.today.dur} fps={FPS} width={W} height={H} />
			</Folder>
		</>
	);
};

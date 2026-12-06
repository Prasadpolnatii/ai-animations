import {Composition} from 'remotion';
import {DURATION_MS, JonahReel} from './jonah/JonahReel';
import {BethlehemReel, DURATION_MS as BETHLEHEM_MS} from './bethlehem/BethlehemReel';
import {CastSheet} from './CastSheet';
import {Cover} from './Cover';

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
			<Composition
				id="BethlehemReel"
				component={BethlehemReel}
				durationInFrames={Math.round((BETHLEHEM_MS / 1000) * 30)}
				fps={30}
				width={1080}
				height={1920}
			/>
			{/* npx remotion still CastSheet out/cast-sheet.png — check your artwork slots */}
			<Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
			{/* Instagram covers: npx remotion still Cover-run out/cover-run.png */}
			{(['run', 'fish', 'furious'] as const).map((v) => (
				<Composition key={v} id={`Cover-${v}`} component={Cover} defaultProps={{variant: v}} durationInFrames={1} fps={30} width={1080} height={1920} />
			))}
		</>
	);
};

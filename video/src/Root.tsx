import {Composition} from 'remotion';
import {DURATION_MS, JonahReel} from './jonah/JonahReel';
import {BethlehemReel, DURATION_MS as BETHLEHEM_MS} from './bethlehem/BethlehemReel';
import {HerodReel, DURATION_MS as HEROD_MS} from './herod/HerodReel';
import {HerodCover} from './herod/HerodCover';
import {ShipwreckReel, DURATION_MS as SHIPWRECK_MS} from './shipwreck/ShipwreckReel';
import {ShipwreckCover} from './shipwreck/ShipwreckCover';
import {GlobeTest} from './christmas7/GlobeTest';
import {ChristmasReel, DURATION_MS as CHRISTMAS7_MS} from './christmas7/ChristmasReel';
import {ChristmasCover} from './christmas7/ChristmasCover';
import {ThomasCover} from './thomas/ThomasCover';
import {JesusMapCover} from './covers/JesusMapCover';
import {MosesMapCover} from './covers/MosesMapCover';
import {LettersCover} from './covers/LettersCover';
import {ApostlesCover} from './covers/ApostlesCover';
import {JailerCover} from './covers/JailerCover';
import {ArkCover} from './covers/ArkCover';
import {EdenACover} from './covers/EdenACover';
import {EdenBCover} from './covers/EdenBCover';
import {LettersReel, DURATION_MS as LETTERS_MS} from './letters/LettersReel';
import {ApostlesReel, DURATION_MS as APOSTLES_MS} from './apostles/ApostlesReel';
import {JailerReel, DURATION_MS as JAILER_MS} from './jailer/JailerReel';
import {ArkReel, DURATION_MS as ARK_MS} from './ark/ArkReel';
import {EdenAReel, DURATION_MS as EDENA_MS} from './edenA/EdenAReel';
import {EdenBReel, DURATION_MS as EDENB_MS} from './edenB/EdenBReel';
import {AraratReel, DURATION_MS as ARARAT_MS} from './ararat/AraratReel';
import {AraratCover} from './covers/AraratCover';
import {SinaiReel, DURATION_MS as SINAI_MS} from './sinai/SinaiReel';
import {SinaiCover} from './covers/SinaiCover';
import {XmasWorldReel, DURATION_MS as XMASWORLD_MS} from './xmasworld/XmasWorldReel';
import {XmasWorldCover} from './covers/XmasWorldCover';
import {Test3D} from './goldtour/Test3D';
import {GoldTour, GOLD_TOUR_FRAMES} from './goldtour/GoldTour';
import {ThomasReel, DURATION_MS as THOMAS_MS} from './thomas/ThomasReel';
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
			<Composition id="Cover-herod" component={HerodCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="HerodReel" component={HerodReel} durationInFrames={Math.round((HEROD_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="Cover-christmas7" component={ChristmasCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-thomas" component={ThomasCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-jesus-map" component={JesusMapCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-moses-map" component={MosesMapCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-letters" component={LettersCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-apostles" component={ApostlesCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-jailer" component={JailerCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-ark" component={ArkCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-edenA" component={EdenACover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-edenB" component={EdenBCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-ararat" component={AraratCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-sinai" component={SinaiCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Cover-xmasworld" component={XmasWorldCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="Test3D" component={Test3D} durationInFrames={60} fps={30} width={1080} height={1920} />
			<Composition id="GoldTour" component={GoldTour} durationInFrames={GOLD_TOUR_FRAMES} fps={30} width={1080} height={1920} />
			<Composition id="ApostlesReel" component={ApostlesReel} durationInFrames={Math.round((APOSTLES_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="JailerReel" component={JailerReel} durationInFrames={Math.round((JAILER_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="ArkReel" component={ArkReel} durationInFrames={Math.round((ARK_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="EdenAReel" component={EdenAReel} durationInFrames={Math.round((EDENA_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="EdenBReel" component={EdenBReel} durationInFrames={Math.round((EDENB_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="AraratReel" component={AraratReel} durationInFrames={Math.round((ARARAT_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="SinaiReel" component={SinaiReel} durationInFrames={Math.round((SINAI_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="XmasWorldReel" component={XmasWorldReel} durationInFrames={Math.round((XMASWORLD_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="LettersReel" component={LettersReel} durationInFrames={Math.round((LETTERS_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="ThomasReel" component={ThomasReel} durationInFrames={Math.round((THOMAS_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="ChristmasJan7Reel" component={ChristmasReel} durationInFrames={Math.round((CHRISTMAS7_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			<Composition id="GlobeTest" component={GlobeTest} durationInFrames={60} fps={30} width={1080} height={1920} />
			<Composition id="Cover-shipwreck" component={ShipwreckCover} durationInFrames={1} fps={30} width={1080} height={1920} />
			<Composition id="ShipwreckReel" component={ShipwreckReel} durationInFrames={Math.round((SHIPWRECK_MS / 1000) * 30)} fps={30} width={1080} height={1920} />
			{/* npx remotion still CastSheet out/cast-sheet.png — check your artwork slots */}
			<Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
			{/* Instagram covers: npx remotion still Cover-run out/cover-run.png */}
			{(['run', 'fish', 'furious'] as const).map((v) => (
				<Composition key={v} id={`Cover-${v}`} component={Cover} defaultProps={{variant: v}} durationInFrames={1} fps={30} width={1080} height={1920} />
			))}
		</>
	);
};

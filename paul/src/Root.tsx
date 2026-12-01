import React from "react";
import { Composition, Folder, Still } from "remotion";
import { Paul } from "./Paul";
import { StormTest } from "./StormTest";
import { WreckTest } from "./WreckTest";
import { LookTest } from "./LookTest";
import { ChannelBanner, ChannelBannerLight, ThumbnailGlobe, ThumbnailGlobeS, ThumbnailWide } from "./ThumbnailGlobe";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDE, WIDTH } from "./timeline";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Paul" component={Paul} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Folder name="Thumbnails">
      {/* the covers match the format being rendered (REMOTION_FORMAT=wide for the 16:9 one) */}
      {WIDE ? (
        <>
          <Still id="ThumbnailWide" component={ThumbnailWide} width={1920} height={1080} />
          <Still id="ChannelBanner" component={ChannelBanner} width={1920} height={1080} />
          <Still id="ChannelBannerLight" component={ChannelBannerLight} width={1920} height={1080} />
        </>
      ) : (
        <>
          <Still id="ThumbnailGlobe" component={ThumbnailGlobe} width={WIDTH} height={HEIGHT} />
          <Still id="ThumbnailGlobeS" component={ThumbnailGlobeS} width={WIDTH} height={HEIGHT} />
        </>
      )}
    </Folder>
    <Folder name="Tests">
      <Composition id="StormTest" component={StormTest} durationInFrames={250} fps={30} width={1080} height={1920} />
      <Composition
        id="LookTest"
        component={LookTest}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ frame: 1336, view: { lon: 34.8, lat: 37.0, radius: 5600 } }}
      />
      <Composition id="WreckTest" component={WreckTest} durationInFrames={120} fps={30} width={1080} height={1920} />
    </Folder>
  </>
);

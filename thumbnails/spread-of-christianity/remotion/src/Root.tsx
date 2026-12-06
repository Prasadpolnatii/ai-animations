import { Composition } from "remotion";
import { ConceptD, conceptDSchema } from "./ConceptD";

// 7-second reveal; the last frame is the thumbnail (render it with `npm run still`).
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ConceptD"
      component={ConceptD}
      schema={conceptDSchema}
      durationInFrames={210}
      fps={30}
      width={1280}
      height={720}
      defaultProps={{ headline: "CHRISTIANITY", from: "AD 30", to: "TODAY", place: "JERUSALEM" }}
    />
  );
};

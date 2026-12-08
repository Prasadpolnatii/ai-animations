import React from "react";
import { AbsoluteFill } from "remotion";
import { C, F } from "../theme";
import { CHAPTER_META } from "../data/chapterMeta";

/** Stand-in for chapters not built yet: keeps the full-length timeline playable and in sync. */
export const PendingChapter: React.FC<{ id: string }> = ({ id }) => (
  <AbsoluteFill style={{ backgroundColor: C.bg, alignItems: "center", justifyContent: "center" }}>
    <div style={{ fontFamily: F.sans, fontSize: 26, letterSpacing: 6, color: C.muted, textTransform: "uppercase" }}>
      Scene in production · {CHAPTER_META[id]?.title ?? id}
    </div>
  </AbsoluteFill>
);

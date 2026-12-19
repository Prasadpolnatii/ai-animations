import { LonLat } from "../lib/geo";

/** First-century city walls (approximate, simplified), as in the cold open. */
export const WALLS: LonLat[] = [
  [35.2276, 31.7764], [35.23, 31.7766], [35.2325, 31.7768], [35.2345, 31.7772], [35.2347, 31.7798],
  [35.2369, 31.7801], [35.2372, 31.7762], [35.2365, 31.7728], [35.2353, 31.7701], [35.2326, 31.7704],
  [35.2292, 31.7718], [35.2268, 31.7738], [35.2276, 31.7764],
];
/** Agrippa I's "Third Wall", begun c. AD 41-44 (approximate course). */
export const THIRD_WALL: LonLat[] = [[35.2276, 31.7764], [35.2268, 31.7805], [35.2275, 31.784], [35.231, 31.7852], [35.2345, 31.7838], [35.2369, 31.7801]];
/** Herod's Temple platform (approximate). */
export const TEMPLE_PLATFORM: LonLat[] = [[35.2338, 31.7808], [35.2369, 31.7804], [35.2374, 31.7763], [35.2346, 31.776]];
/** The old quarry with rock-cut tombs where the Holy Sepulchre now stands (approx.). */
export const QUARRY: LonLat[] = [[35.2285, 31.7778], [35.2305, 31.7778], [35.2307, 31.7792], [35.2287, 31.7793]];

// The last night, hour by hour (traditional / scholarly locations, approximate).
export const R_SUPPER_TO_GETHSEMANE: LonLat[] = [[35.229, 31.7716], [35.2325, 31.7708], [35.2362, 31.7722], [35.2381, 31.7765], [35.2398, 31.7794]];
export const R_GETHSEMANE_TO_CAIAPHAS: LonLat[] = [[35.2398, 31.7794], [35.2382, 31.7772], [35.2362, 31.7732], [35.232, 31.7716], [35.2298, 31.7722]];
export const R_CAIAPHAS_TO_PILATE: LonLat[] = [[35.2298, 31.7722], [35.2286, 31.7741], [35.2285, 31.776]];
export const R_PILATE_TO_ANTIPAS: LonLat[] = [[35.2285, 31.776], [35.2302, 31.7764], [35.2322, 31.7766]];
export const R_ANTIPAS_TO_PILATE: LonLat[] = [[35.2322, 31.7766], [35.2304, 31.7759], [35.2285, 31.776]];
export const R_PILATE_TO_GOLGOTHA: LonLat[] = [[35.2285, 31.776], [35.2283, 31.7772], [35.2296, 31.7784]];
export const VIA_DOLOROSA: LonLat[] = [[35.2338, 31.7804], [35.2318, 31.7802], [35.2305, 31.7797], [35.2302, 31.779], [35.2296, 31.7784]];
export const HASMONEAN_PALACE: LonLat = [35.2322, 31.7766];
export const ROADS_OUT: LonLat[][] = [
  [[35.2296, 31.7784], [35.2282, 31.7815], [35.2255, 31.785]],
  [[35.2296, 31.7784], [35.2262, 31.7782], [35.222, 31.7775]],
];

// The script, in the channel's style. Captions (2–4 words, last keyword gold)
// are generated from the narration's word timing by
// narration/build_narration.py; titles are pinned to the shots.
import { SHOT_TIMES, CAPTIONS as GEN, QUOTE, DURATION } from './captions.gen.js';

export const HANDLE = '@calledtoserve_18';
export const CAPTIONS = GEN;
const S = (n) => SHOT_TIMES[n];

export const TITLES = [
  { t0: 0.15, t1: S('SHATTER')[1] - 0.15, small: 'A STONE IN THE DARK', big: 'THE OLDEST BIBLE', kind: 'gold' },
  { t0: S('GLOBE')[0] + 0.3, t1: S('GLOBE')[1] - 0.1, big: '1947', count: { from: 1900, to: 1947, plain: true }, small: 'JUDEAN DESERT', kind: 'gold', smallBelow: true },
  { t0: S('CLIFFS')[0] + 0.3, t1: S('CLIFFS')[1] - 0.1, big: 'Cave 1', small: 'QUMRAN', kind: 'serif' },
  { t0: S('CAVE')[1] - 3.2, t1: S('CAVE')[1] - 0.1, big: 'Seven scrolls', small: 'HIDDEN FOR 2,000 YEARS', kind: 'serif' },
  { t0: S('SCROLL')[0] + 0.3, t1: S('SCROLL')[1] - 0.15, big: 'The Great Isaiah Scroll', small: '54 COLUMNS · 7.3 METRES', kind: 'serif' },
  { t0: S('GAP')[0] + 0.3, t1: S('GAP')[1] - 0.1, big: '1,000', count: { from: 0, to: 1000, dur: S('GAP')[1] - S('GAP')[0] - 0.8 }, small: 'YEARS OLDER', kind: 'gold', smallBelow: true },
  { t0: S('OUTRO')[0] + 0.3, t1: DURATION - 0.3, big: 'The Dead Sea Scrolls', small: 'SHRINE OF THE BOOK · JERUSALEM', kind: 'serif' },
];

// centred quote card while the narrator reads Isaiah 40:8 (King James Version, public domain)
export const QUOTES = [
  {
    t0: QUOTE.t0,
    t1: QUOTE.t1,
    lines: ['“The grass withereth,', 'the flower fadeth:', 'but the word of our God', 'shall stand for ever.”'],
    cite: 'ISAIAH 40:8',
  },
];

// scripture reference in the channel's serif, like its "2 Kings 20:20" cards
export const FOOTNOTES = [{ t0: DURATION - 4.6, t1: DURATION - 0.3, text: 'Isaiah 40:8  ·  Great Isaiah Scroll (1QIsaᵃ)', y: 1300 }];

// image credits, small, like the channel's "CC BY" lines
export const CREDITS = [{ t0: S('GLOBE')[0] + 0.3, t1: S('MAP')[1] - 0.1, text: 'Imagery: NASA Blue Marble · Natural Earth' }];

// The script. One phrase at a time; the [bracketed] word is gold.
// Hooks are placed every few seconds: the crash, the goat, the cave,
// "SCROLLS", the 1,000-year twist, the verse, the newspaper ad, a question.
// Shot boundaries and cue times live in C++ (cpp/timeline.hpp).
export const CAPTIONS = [
  [0.3, 'A SHEPHERD THREW A [STONE]'],
  [1.5, 'INTO A DARK [CAVE]'],
  [2.75, 'AND HEARD SOMETHING [SHATTER]'],
  [4.3, 'WHAT HE FOUND WAS [2,000] YEARS OLD'],
  [6.3, 'THIS HAPPENED IN [1947]'],
  [8.2, 'NEAR THE [DEAD SEA]'],
  [10.8, 'AT A PLACE CALLED [QUMRAN]'],
  [12.8, 'HE WAS LOOKING FOR A LOST [GOAT]'],
  [15.3, 'HIGH IN THESE [CLIFFS]'],
  [17.1, 'WAS A CAVE NO ONE HAD [ENTERED]'],
  [18.9, 'FOR ALMOST [2,000] YEARS'],
  [21.3, 'INSIDE: TALL CLAY [JARS]'],
  [22.9, 'AND INSIDE THE JARS…'],
  [24.4, '[SCROLLS]'],
  [25.9, 'WRAPPED IN [LINEN]'],
  [27.8, 'ONE HELD THE ENTIRE BOOK OF [ISAIAH]'],
  [29.8, 'ALL [66] CHAPTERS'],
  [31.6, 'OVER [7] METRES LONG'],
  [34.3, "BUT HERE'S THE [CRAZY] PART"],
  [36.1, 'IT WAS [1,000] YEARS OLDER'],
  [38.2, 'THAN ANY COPY WE [HAD]'],
  [40.8, 'AND THE TEXT WAS NEARLY [IDENTICAL]'],
  [42.6, 'AFTER 1,000 YEARS OF [COPYING]'],
  [44.3, null],
  [47.2, 'IN 1954 FOUR SCROLLS WERE [FOR SALE]'],
  [49.0, 'IN A NEWSPAPER [AD]'],
  [50.4, 'ISRAEL BOUGHT THEM FOR [$250,000]'],
  [52.3, "TODAY THEY'RE IN [JERUSALEM]"],
  [54.4, 'WHAT SHOULD WE UNCOVER [NEXT]?'],
  [57.4, null],
];

export const TITLES = [
  { t0: 0.15, t1: 5.9, small: 'A STONE · A CAVE · A SECRET', big: 'THE OLDEST BIBLE', kind: 'gold' },
  { t0: 6.2, t1: 10.3, big: '1947', count: { from: 1900, to: 1947, plain: true }, small: 'JUDEAN DESERT', kind: 'gold', smallBelow: true },
  { t0: 15.3, t1: 20.8, big: 'Cave 1', small: 'QUMRAN', kind: 'serif' },
  { t0: 24.4, t1: 27.3, big: 'Seven scrolls', small: 'HIDDEN FOR 2,000 YEARS', kind: 'serif' },
  { t0: 27.8, t1: 33.8, big: 'The Great Isaiah Scroll', small: '54 COLUMNS · 7.3 METRES', kind: 'serif' },
  { t0: 34.4, t1: 40.3, big: '1,000', count: { from: 0, to: 1000, dur: 5.2 }, small: 'YEARS OLDER', kind: 'gold', smallBelow: true },
  { t0: 52.2, t1: 57.6, big: 'The Dead Sea Scrolls', small: 'SHRINE OF THE BOOK · JERUSALEM', kind: 'serif' },
];

// centred quote card (Isaiah 40:8, King James Version — public domain)
export const QUOTES = [
  {
    t0: 44.5,
    t1: 46.9,
    lines: ['“The grass withereth,', 'the flower fadeth:', 'but the word of our God', 'shall stand for ever.”'],
    cite: 'ISAIAH 40:8',
  },
];

export const FOOTNOTES = [{ t0: 55.6, t1: 57.6, text: 'Great Isaiah Scroll (1QIsaᵃ) · c. 125 BC' }];

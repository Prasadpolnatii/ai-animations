// The script. One phrase at a time; the [bracketed] word is gold.
// Shot boundaries live in C++ (cpp/timeline.hpp).
export const CAPTIONS = [
  [0.3, 'BUILT OVER [2,000] YEARS AGO'],
  [2.0, 'WITH HAND-CUT BRONZE [GEARS]'],
  [3.7, 'LOST AT THE BOTTOM OF THE [SEA]'],
  [5.8, 'IN [1900]'],
  [7.2, 'SPONGE DIVERS FLED A [STORM]'],
  [8.9, 'AND SHELTERED BY AN [ISLAND]'],
  [10.8, 'THE ISLAND OF [ANTIKYTHERA]'],
  [12.8, 'ONE DIVER WENT [DOWN]'],
  [15.3, 'HE THOUGHT HE SAW [BODIES]'],
  [17.0, 'THEY WERE [STATUES]'],
  [18.6, 'FROM AN ANCIENT [SHIPWRECK]'],
  [20.1, 'AND ONE STRANGE [LUMP]'],
  [21.8, 'NO ONE KNEW WHAT IT [WAS]'],
  [23.5, 'UNTIL [X-RAYS]'],
  [25.1, 'REVEALED [GEARS] INSIDE'],
  [26.8, 'ABOUT [30] OF THEM'],
  [28.8, 'TURN THE [HANDLE]'],
  [30.4, 'AND THE GEARS [CALCULATE]'],
  [32.0, 'WHERE THE SUN AND [MOON] ARE'],
  [33.6, 'ACROSS THE [ZODIAC]'],
  [35.3, 'A SPIRAL OF [223] MONTHS'],
  [37.4, 'MARKED EVERY [ECLIPSE]'],
  [39.8, 'IT PREDICTED [ECLIPSES]'],
  [41.5, '[YEARS] IN ADVANCE'],
  [43.1, 'DOWN TO THE [HOUR]'],
  [44.8, 'NOTHING LIKE IT FOR [1,000] YEARS'],
  [46.9, 'SO WHO [BUILT] IT?'],
  [49.4, null],
];

export const TITLES = [
  { t0: 0.2, t1: 5.2, small: 'BEFORE CLOCKS · BEFORE ELECTRICITY', big: 'A COMPUTER', kind: 'gold' },
  { t0: 5.7, t1: 10.3, big: '1900', count: { from: 1700, to: 1900, plain: true }, small: 'AEGEAN SEA', kind: 'gold', smallBelow: true },
  { t0: 15.3, t1: 21.3, big: 'The wreck', small: '1ST CENTURY BC', kind: 'serif' },
  { t0: 21.7, t1: 28.3, big: 'Fragment A', small: 'NATIONAL ARCHAEOLOGICAL MUSEUM', kind: 'serif' },
  { t0: 28.7, t1: 34.8, big: 'The Antikythera Mechanism', small: 'RECONSTRUCTION', kind: 'serif' },
  { t0: 35.2, t1: 39.3, big: '223 months', small: 'THE SAROS DIAL', kind: 'gold', smallBelow: true },
  { t0: 42.35, t1: 44.3, big: 'TOTALITY', kind: 'gold' },
  { t0: 44.8, t1: 49.6, big: 'Analog computer', small: 'THE OLDEST KNOWN', kind: 'serif' },
];

export const FOOTNOTES = [{ t0: 46.6, t1: 49.6, text: 'Antikythera Mechanism · c. 2nd–1st century BC' }];

// Every scene's start frame and length, at 30 fps. Edit here to retime the reel.
export const T = {
	hook: {from: 0, dur: 120},
	voyage: {from: 120, dur: 900},
	math: {from: 1020, dur: 240},
	today: {from: 1260, dur: 120},
	cta: {from: 1380, dur: 90},
};

export const TOTAL = T.cta.from + T.cta.dur; // 1470 frames = 49 s

// Beats inside the voyage scene (relative to T.voyage.from)
export const V = {
	leg1: 20, // Caesarea -> Fair Havens
	leg1End: 200,
	warn: 100,
	ignore: 200,
	storm: 240, // Euroclydon hits
	leg2End: 330, // reaches Cauda
	drift: 345, // 14-day drift begins
	driftEnd: 650,
	land: 660, // Malta
	all276: 780,
	end: 900,
};

// Lightning strikes (absolute voyage frames)
export const BOLTS = [8, 52, 246, 262, 300, 372, 431, 488, 540, 602];

// On-screen captions, absolute frames. *word* = yellow highlight, !word! = red.
export type Cue = {from: number; to: number; text: string; ref?: string};

const v = (f: number) => T.voyage.from + f;

export const CAPTIONS: Cue[] = [
	{from: v(8), to: v(100), text: 'AROUND AD 60, PAUL IS SHIPPED TO *ROME* AS A PRISONER', ref: 'ACTS 27:1'},
	{from: v(100), to: v(200), text: 'PAUL WARNS THEM: THIS VOYAGE WILL END IN !DISASTER!', ref: 'ACTS 27:10'},
	{from: v(200), to: v(255), text: 'THEY IGNORE HIM…', ref: 'ACTS 27:11'},
	{from: v(255), to: v(345), text: 'THEN A HURRICANE WIND HITS: *EUROCLYDON*', ref: 'ACTS 27:14'},
	{from: v(345), to: v(425), text: 'NO SUN. NO STARS. FOR !MANY DAYS!', ref: 'ACTS 27:20'},
	{from: v(425), to: v(505), text: 'THEY THROW THE CARGO AND TACKLE OVERBOARD', ref: 'ACTS 27:18-19'},
	{from: v(505), to: v(600), text: 'PAUL: *NOT ONE LIFE* WILL BE LOST', ref: 'ACTS 27:22'},
	{from: v(600), to: v(660), text: 'THE *14TH NIGHT*…', ref: 'ACTS 27:27'},
	{from: v(660), to: v(720), text: 'THEY HIT AN ISLAND CALLED *MELITA*', ref: 'ACTS 28:1'},
	{from: v(720), to: v(780), text: 'TODAY WE CALL IT *MALTA*'},
	{from: v(780), to: v(900), text: 'ALL *276* REACHED LAND SAFELY', ref: 'ACTS 27:37, 44'},

	{from: T.math.from + 5, to: T.math.from + 110, text: '1848: A SCOTTISH SAILOR DID *THE MATH*'},
	{from: T.math.from + 150, to: T.math.from + 240, text: 'IT MATCHES ACTS 27 *ALMOST EXACTLY*'},

	{from: T.today.from + 5, to: T.today.from + 120, text: 'MALTA STILL CELEBRATES IT *EVERY 10 FEBRUARY*'},
];

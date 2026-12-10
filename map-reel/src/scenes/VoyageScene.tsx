import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {MedMap, type MapLabel} from '../components/MedMap';
import {Storm, flashAt} from '../components/Storm';
import {CounterBadge} from '../components/CounterBadge';
import {LEG1, LEG2, LEG3, P, walk} from '../geo';
import {BOLTS, V} from '../timeline';
import {C} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const smooth = Easing.bezier(0.65, 0, 0.35, 1);
const pop = Easing.bezier(0.34, 1.56, 0.64, 1);

// Camera keyframes: [frame, lon, lat, mercator scale]
const KEYS: [number, number, number, number][] = [
	[0, 24, 37, 1300],
	[30, 31.5, 35.0, 3000],
	[200, 27.5, 35.4, 3300],
	[260, 25.2, 35.2, 4300],
	[345, 24.0, 35.2, 4200],
	[430, 20.5, 35.5, 2500],
	[620, 16.0, 35.8, 2900],
	[690, P.maltaCentre[0], P.maltaCentre[1], 70000],
	[900, P.maltaCentre[0], P.maltaCentre[1], 80000],
];

const camera = (f: number) => {
	const frames = KEYS.map((k) => k[0]);
	const o = {...clamp, easing: smooth};
	return {
		lon: interpolate(f, frames, KEYS.map((k) => k[1]), o),
		lat: interpolate(f, frames, KEYS.map((k) => k[2]), o),
		scale: Math.exp(interpolate(f, frames, KEYS.map((k) => Math.log(k[3])), o)),
	};
};

// Smith's figure for Cauda -> Malta, so the counter agrees with the math scene.
const LEG3_MILES = 476;

const fade = (f: number, a: number, b: number, c = Infinity, d = Infinity) =>
	Math.min(
		interpolate(f, [a, b], [0, 1], clamp),
		c === Infinity ? 1 : interpolate(f, [c, d], [1, 0], clamp),
	);

export const VoyageScene: React.FC = () => {
	const f = useCurrentFrame();
	const cam = camera(f);

	const t1 = interpolate(f, [V.leg1, V.leg1End], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
	const t2 = interpolate(f, [V.storm - 25, V.leg2End], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
	const t3 = interpolate(f, [V.drift, V.driftEnd], [0, 1], clamp);
	const r1 = walk(LEG1, t1);
	const r2 = walk(LEG2, t2);
	const r3 = walk(LEG3, t3);

	const active = f < V.storm - 25 ? r1 : f < V.drift ? r2 : r3;
	const at = active[active.length - 1];
	const prev = active.length > 1 ? active[active.length - 2] : LEG1[1];

	// Storm builds when Euroclydon hits and clears as Malta appears.
	const storm = interpolate(f, [V.storm - 10, V.storm + 10, V.driftEnd - 20, V.land + 10], [0, 1, 1, 0], clamp);
	const flash = flashAt(f, BOLTS);
	const shake = storm > 0.2 ? Math.sin(f * 1.9) * 6 * storm + flash * 10 * Math.sin(f * 7) : 0;

	const day = Math.min(14, 1 + Math.floor(t3 * 13.999));
	const miles = Math.round(t3 * LEG3_MILES);
	const countersO = fade(f, V.drift, V.drift + 12, V.land + 30, V.land + 45);

	const labels: MapLabel[] = [
		{text: 'CAESAREA', at: P.caesarea, o: fade(f, 14, 26, V.storm, V.storm + 20), dy: 70, color: C.gold},
		{text: 'MYRA', at: P.myra, o: fade(f, 95, 110, V.storm, V.storm + 20), dy: -40},
		{text: 'CRETE', at: [24.9, 35.3], o: fade(f, 150, 165, V.drift + 60, V.drift + 80), size: 60, color: C.gold, dy: 0},
		{text: 'FAIR HAVENS', at: P.fairHavens, o: fade(f, 185, 200, V.storm + 40, V.storm + 60), dy: 70, size: 40},
		{text: 'CAUDA', at: P.cauda, o: fade(f, V.leg2End - 15, V.leg2End, V.drift + 60, V.drift + 80), dy: 75, sub: 'ACTS 27:16'},
		{text: 'SICILY', at: [14.1, 37.5], o: fade(f, 470, 490, V.land, V.land + 15), color: C.gold, size: 54, dy: 0},
		{text: 'MELITA', at: P.malta, o: fade(f, V.land + 20, V.land + 35), dy: -190, size: 80, color: C.yellow, sub: 'TODAY: MALTA'},
	];

	const destPin = {at: P.malta, o: interpolate(f, [V.land + 15, V.land + 30], [0, 1], {...clamp, easing: pop}), color: C.red};
	const startPin = {at: P.caesarea, o: fade(f, 10, 22, V.storm, V.storm + 20), color: C.gold};

	const all = interpolate(f, [V.all276, V.all276 + 50], [0, 276], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: C.sea}}>
			<AbsoluteFill style={{translate: `${shake}px ${shake * 0.4}px`, scale: 1 + storm * 0.03}}>
				<MedMap
					lon={cam.lon}
					lat={cam.lat}
					scale={cam.scale}
					routes={[
						{coords: r1, color: C.route},
						{coords: r2, color: C.red},
						{coords: r3, color: C.storm, dashed: false},
					]}
					ship={{at, prev, o: fade(f, V.leg1 - 6, V.leg1 + 4, V.land + 20, V.land + 30), rock: storm}}
					labels={labels}
					pins={[startPin, destPin]}
				/>
			</AbsoluteFill>

			<Storm intensity={storm} bolts={BOLTS} />

			{/* Day / distance counters during the drift */}
			<CounterBadge
				o={countersO}
				items={[
					{label: 'DAY', value: String(day), color: day === 14 ? C.yellow : '#fff'},
					{label: 'DRIFTED', value: `${miles}`, unit: 'MILES', color: '#fff'},
				]}
			/>

			{/* 276 survivors counter */}
			<CounterBadge
				o={fade(f, V.all276, V.all276 + 10)}
				items={[{label: 'SURVIVORS', value: `${Math.round(all)} / 276`, color: C.green}]}
			/>
		</AbsoluteFill>
	);
};

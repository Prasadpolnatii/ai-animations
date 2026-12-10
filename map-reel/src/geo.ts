import {geoArea, geoBounds, geoDistance, geoInterpolate} from 'd3-geo';
import {feature} from 'topojson-client';
import type {Feature, MultiPolygon, Polygon, Position} from 'geojson';
import type {GeometryCollection, Topology} from 'topojson-specification';
import world from 'world-atlas/countries-10m.json';

type LonLat = [number, number];

// Natural Earth 1:10m land (public domain) via world-atlas. Modern borders are left out on purpose:
// this is a first-century voyage.
const topo = world as unknown as Topology<{land: GeometryCollection}>;
const landFc = feature(topo, topo.objects.land) as unknown as {features: Feature<MultiPolygon>[]};

// Keep only polygons around the Mediterranean, and drop any mis-wound polygon that would
// otherwise fill the whole sphere.
const polys: Position[][][] = landFc.features[0].geometry.coordinates.filter((p) => {
	const g: Polygon = {type: 'Polygon', coordinates: p};
	if (geoArea(g) > 2 * Math.PI) return false;
	const [[x0, y0], [x1, y1]] = geoBounds(g);
	// x0 > x1 means the polygon wraps the antimeridian (Afro-Eurasia): always keep it.
	if (x0 > x1) return true;
	return x1 > -12 && x0 < 48 && y1 > 22 && y0 < 50;
});
export const LAND: Feature<MultiPolygon> = {
	type: 'Feature',
	properties: {},
	geometry: {type: 'MultiPolygon', coordinates: polys},
};

// Places named in Acts 27-28 (approximate ancient sites).
export const P = {
	caesarea: [34.89, 32.5] as LonLat,
	sidon: [35.37, 33.56] as LonLat,
	myra: [29.97, 36.2] as LonLat,
	cnidus: [27.37, 36.69] as LonLat,
	salmone: [26.31, 35.3] as LonLat,
	fairHavens: [24.8, 34.93] as LonLat,
	cauda: [24.08, 34.84] as LonLat,
	malta: [14.405, 35.965] as LonLat, // St Paul's Bay / St Paul's Islands
	maltaCentre: [14.4, 35.92] as LonLat,
};

// Leg 1: Caesarea -> Fair Havens (Acts 27:1-8). Leg 2: storm to Cauda (27:13-16).
// Leg 3: 14-day drift to Malta (27:17-28:1).
export const LEG1: LonLat[] = [P.caesarea, [35.0, 33.2], P.sidon, [35.2, 35.0], [34.8, 35.95], [33.0, 36.2], [31.0, 36.15], P.myra, [28.6, 36.45], P.cnidus, [26.9, 35.8], P.salmone, [25.7, 34.85], P.fairHavens];
export const LEG2: LonLat[] = [P.fairHavens, [24.72, 34.97], [24.45, 35.02], [24.25, 34.92], P.cauda];
export const LEG3: LonLat[] = [P.cauda, [22.5, 35.05], [20.5, 35.4], [18.2, 35.7], [16.2, 35.95], [15.0, 36.02], P.malta];

// Walk a polyline on the sphere: returns the coordinates from the start up to fraction t.
export const walk = (line: LonLat[], t: number) => {
	const segs = line.slice(1).map((p, k) => geoDistance(line[k], p));
	const total = segs.reduce((a, b) => a + b, 0);
	let left = Math.max(0, Math.min(1, t)) * total;
	const out: LonLat[] = [line[0]];
	for (let k = 0; k < segs.length; k++) {
		if (left >= segs[k]) {
			out.push(line[k + 1]);
			left -= segs[k];
			continue;
		}
		const f = segs[k] === 0 ? 0 : left / segs[k];
		const interp = geoInterpolate(line[k], line[k + 1]);
		for (let s = 1; s <= 8; s++) out.push(interp((f * s) / 8) as LonLat);
		break;
	}
	return out;
};

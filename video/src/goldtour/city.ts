// Geometry for the golden city tour: real OpenStreetMap streets as flat ribbons and real building footprints as
// one merged extruded mesh (local metres: x east, z south, y up). Built once per tab and cached.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type CityData = {
	stops: Record<string, [number, number]>;
	order: string[];
	roads: number[][]; // [class, x0, z0, x1, z1, ...]
	buildings: number[][]; // [height, x0, z0, ...]
	routes: number[][]; // [x0, z0, x1, z1, ...]
};

/** Flat ribbons along polylines (one geometry), lifted to y. */
export const ribbons = (lines: number[][], width: number, y: number): THREE.BufferGeometry => {
	const pos: number[] = [];
	for (const l of lines) {
		for (let i = 0; i + 3 < l.length; i += 2) {
			const x0 = l[i];
			const z0 = l[i + 1];
			const x1 = l[i + 2];
			const z1 = l[i + 3];
			const dx = x1 - x0;
			const dz = z1 - z0;
			const n = Math.hypot(dx, dz) || 1;
			// extend each segment by half a width so joints close
			const ex = (dx / n) * width * 0.5;
			const ez = (dz / n) * width * 0.5;
			const ox = (-dz / n) * width * 0.5;
			const oz = (dx / n) * width * 0.5;
			const a = [x0 - ex + ox, y, z0 - ez + oz];
			const b = [x0 - ex - ox, y, z0 - ez - oz];
			const c = [x1 + ex + ox, y, z1 + ez + oz];
			const d = [x1 + ex - ox, y, z1 + ez - oz];
			pos.push(...a, ...b, ...c, ...b, ...d, ...c);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.computeVertexNormals();
	return g;
};

/** All building footprints extruded to their heights, merged into one geometry. */
export const buildingsGeometry = (buildings: number[][], maxDist = 1e9): THREE.BufferGeometry => {
	const parts: THREE.BufferGeometry[] = [];
	for (const b of buildings) {
		const h = b[0];
		const pts: THREE.Vector2[] = [];
		for (let i = 1; i + 1 < b.length; i += 2) pts.push(new THREE.Vector2(b[i], -b[i + 1]));
		if (pts.length < 3 || Math.hypot(pts[0].x, pts[0].y) > maxDist) continue;
		const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {depth: h, bevelEnabled: false});
		g.rotateX(-Math.PI / 2);
		g.deleteAttribute('uv');
		parts.push(g.index ? g.toNonIndexed() : g);
	}
	const merged = mergeGeometries(parts, false)!;
	merged.computeVertexNormals();
	return merged;
};

/** Cumulative-length sampler for a route polyline (for the comet). */
export const routeSampler = (r: number[]) => {
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i + 1 < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
	const cum = [0];
	for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
	const total = cum[cum.length - 1];
	const at = (t: number) => {
		const d = Math.max(0, Math.min(1, t)) * total;
		let i = 1;
		while (i < cum.length - 1 && cum[i] < d) i++;
		const k = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
		return new THREE.Vector2().lerpVectors(pts[i - 1], pts[i], k);
	};
	/** the polyline up to fraction t, flattened */
	const upTo = (t: number) => {
		const d = Math.max(0, Math.min(1, t)) * total;
		const out: number[] = [];
		for (let i = 0; i < pts.length; i++) {
			if (cum[i] <= d) out.push(pts[i].x, pts[i].y);
			else {
				const p = at(t);
				out.push(p.x, p.y);
				break;
			}
		}
		return out;
	};
	return {pts, total, at, upTo};
};

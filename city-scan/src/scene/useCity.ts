import { useEffect, useState } from "react";
import { BufferAttribute, BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Sphere, Vector3 } from "three";
import { staticFile, useDelayRender } from "remotion";

export type Road = {
  name: string;
  cls: string;
  oneway: -1 | 0 | 1;
  w: number;
  lanes: number;
  core: boolean;
  pts: number[];
};
type Tile = [start: number, count: number, x: number, y: number, z: number, radius: number];
type MeshInfo = { attrs: [string, number][]; vertices: number; indices: number; tiles: Tile[] };
type MeshName = "solid" | "edges" | "ground" | "props";
type Manifest = { total: number; roads: Road[]; meshes: Record<MeshName, MeshInfo> };
/** Each mesh is a list of tiles that share one buffer, so hidden tiles cost nothing. */
export type City = { total: number; roads: Road[] } & Record<MeshName, BufferGeometry[]>;

const get = async (file: string) => {
  const res = await fetch(staticFile(`city/${file}`));
  if (!res.ok) throw new Error(`${file} is missing. Run "npm run city" first.`);
  return res;
};

const loadMesh = async (name: string, info: MeshInfo) => {
  const buf = await (await get(`${name}.bin`)).arrayBuffer();
  const stride = info.attrs.reduce((s, a) => s + a[1], 0);
  const floats = info.vertices * stride;
  const data = new InterleavedBuffer(new Float32Array(buf, 0, floats), stride);
  const index = new BufferAttribute(new Uint32Array(buf, floats * 4, info.indices), 1);
  const tiles: Tile[] = info.tiles.length ? info.tiles : [[0, info.indices, 0, 0, 0, 1e6]];
  let offset = 0;
  const attrs = info.attrs.map(([attr, size]) => {
    const a = new InterleavedBufferAttribute(data, size, offset);
    offset += size;
    return [attr, a] as const;
  });
  return tiles.map(([start, count, x, y, z, radius]) => {
    const g = new BufferGeometry();
    attrs.forEach(([attr, a]) => g.setAttribute(attr, a));
    g.setIndex(index);
    g.setDrawRange(start, count);
    g.boundingSphere = new Sphere(new Vector3(x, y, z), radius);
    return g;
  });
};

let cached: Promise<City> | null = null;
const loadCity = () =>
  (cached ??= (async () => {
    const m: Manifest = await (await get("city.json")).json();
    const [solid, edges, ground, props] = await Promise.all([
      loadMesh("solid", m.meshes.solid),
      loadMesh("edges", m.meshes.edges),
      loadMesh("ground", m.meshes.ground),
      loadMesh("props", m.meshes.props),
    ]);
    return { total: m.total, roads: m.roads, solid, edges, ground, props };
  })());

/** Holds the render until the city is in memory, so no frame is ever black. */
export const useCity = () => {
  const [city, setCity] = useState<City | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading the city"));
  useEffect(() => {
    loadCity().then(setCity).catch(cancelRender);
  }, [cancelRender]);
  useEffect(() => {
    if (city) continueRender(handle);
  }, [city, continueRender, handle]);
  return city;
};

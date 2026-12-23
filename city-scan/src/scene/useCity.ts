import { useEffect, useState } from "react";
import { BufferAttribute, BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute } from "three";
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
type MeshInfo = { attrs: [string, number][]; vertices: number; indices: number };
type Manifest = {
  roads: Road[];
  lamps: [number, number, number, number][];
  meshes: Record<"solid" | "edges" | "ground", MeshInfo>;
};
export type City = {
  roads: Road[];
  lamps: Manifest["lamps"];
  solid: BufferGeometry;
  edges: BufferGeometry;
  ground: BufferGeometry;
};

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
  const geometry = new BufferGeometry();
  let offset = 0;
  for (const [attr, size] of info.attrs) {
    geometry.setAttribute(attr, new InterleavedBufferAttribute(data, size, offset));
    offset += size;
  }
  if (info.indices) geometry.setIndex(new BufferAttribute(new Uint32Array(buf, floats * 4, info.indices), 1));
  return geometry;
};

let cached: Promise<City> | null = null;
const loadCity = () =>
  (cached ??= (async () => {
    const m: Manifest = await (await get("city.json")).json();
    const [solid, edges, ground] = await Promise.all([
      loadMesh("solid", m.meshes.solid),
      loadMesh("edges", m.meshes.edges),
      loadMesh("ground", m.meshes.ground),
    ]);
    return { roads: m.roads, lamps: m.lamps, solid, edges, ground };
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

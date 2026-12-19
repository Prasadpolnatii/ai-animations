// Loads the C++ world generator (public/world.wasm) and wraps its exports with
// typed-array helpers. Every view is copied out with .slice() because wasm
// memory may grow (detaching old ArrayBuffers) on the next allocation.
export async function loadWorld(url) {
  const res = await fetch(url);
  const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {});
  const ex = instance.exports;
  const mem = () => ex.memory.buffer;
  const api = {
    ex,
    f32: (ptr, n) => new Float32Array(mem(), ptr, n).slice(),
    u32: (ptr, n) => new Uint32Array(mem(), ptr, n).slice(),
    u8: (ptr, n) => new Uint8Array(mem(), ptr, n).slice(),
    /** copy a Float32Array into wasm memory, returns pointer */
    putF32(arr) {
      const p = ex.alloc(arr.byteLength);
      new Float32Array(mem(), p, arr.length).set(arr);
      return p;
    },
    count: () => ex.last_count(),
    /** run fn with scratch heap that is released afterwards */
    scratch(fn) {
      const m = ex.heap_mark();
      try {
        return fn();
      } finally {
        ex.heap_release(m);
      }
    },
    /** read a mesh whose first float is the vertex count, then interleaved pos/nor/uv */
    interleaved(ptr) {
      const n = new Float32Array(mem(), ptr, 1)[0];
      return new Float32Array(mem(), ptr + 4, n * 8).slice();
    },
  };
  // the edit (shared with the C++ soundtrack via timeline.hpp)
  const e = (i) => ex.ev(i);
  api.timeline = {
    duration: ex.duration(),
    xfade: ex.xfade(),
    shots: Array.from({ length: ex.shot_count() }, (_, i) => ({ id: i, start: ex.shot_start(i), end: ex.shot_end(i), cutIn: !!ex.shot_cut(i) })),
    ev: {
      stoneRelease: e(0), shatter: e(1), slowmo: e(2), lidOpen: e(3), scrolls: e(4),
      unrollStart: e(5), unrollEnd: e(6), crazy: e(7), verseGlow: e(8), adCircle: e(9),
    },
  };
  return api;
}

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
  api.timeline = {
    duration: ex.duration(),
    xfade: ex.xfade(),
    shots: Array.from({ length: ex.shot_count() }, (_, i) => ({ id: i, start: ex.shot_start(i), end: ex.shot_end(i) })),
    drive: (t) => ex.drive(t),
    scanStart: ex.scan_start(),
    scanEnd: ex.scan_end(),
    assembleEnd: ex.assemble_end(),
    totality: ex.totality(),
  };
  return api;
}

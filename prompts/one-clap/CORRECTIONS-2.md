# ONE CLAP: corrections, part 2 (an error in our own engine)

Found by Claude in the engine `on-the-wall/lens`, which `one-clap/lens` was copied from. Codex did nothing wrong here: the error was in the files it was given.
Both corrections are small. Make them in `one-clap/lens/`, build, and draw your still pictures again: everything gets real shadows, so some scenes become darker.

## 1. Nothing throws a shadow (`trace.h`)

Embree 4 gives every shape the mask 1. Our shadow rays look for the mask 2, so they never met anything: people, walls and ladders threw no shadow on the ground.
In `ready()` there are two shapes, one for threads and one for triangles. Set the mask of both to 3:

```cpp
// threads: find
rtcSetGeometryBuildQuality(e, q); rtcCommitGeometry(e); rtcAttachGeometry(g.sc, e);
// replace with
rtcSetGeometryBuildQuality(e, q); rtcSetGeometryMask(e, 3); rtcCommitGeometry(e); rtcAttachGeometry(g.sc, e);

// triangles: find
g.m.idx.size() / 3); rtcCommitGeometry(e); rtcAttachGeometry(g.sc, e);
// replace with
g.m.idx.size() / 3); rtcSetGeometryMask(e, 3); rtcCommitGeometry(e); rtcAttachGeometry(g.sc, e);
```

What to look at afterwards:

- Clear water and glass now shade what lies behind them. Put them into the set with skin 98: `put(model("pool", ...), Xf{}, 98)`. 98 means: it is seen, but throws no shadow.
- Lamps and the sun can now be blocked by walls and roofs that nobody noticed before. If a scene is suddenly dark, look at what stands between it and the light.
- Gold and bronze reflect each other more and can turn red. Make the gold paler: `hex(0xFFE2A6)`.

## 2. Brightness jumps at the end of a melt (`movie.h`)

When two scenes with different exposure melt into each other, the picture kept the exposure of the first one until the end and then jumped. In `blend()`:

```cpp
// find
Grade g = a; g.contrast = mix(a.contrast, b.contrast, k);
// replace with
Grade g = a; g.exposure = b.exposure; g.white = mix(a.white, b.white, k); g.contrast = mix(a.contrast, b.contrast, k);
```

## How to check it

Draw one still picture with a person standing in the sun, from above. Before the correction there is no shadow on the ground, afterwards there is one.

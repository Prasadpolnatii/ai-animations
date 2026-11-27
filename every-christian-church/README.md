# Every Christian Church in 2,000 Years

A 60-second vertical (1080×1920, 30 fps) Remotion Short. A family tree of 25 major
Christian traditions grows from Jerusalem in AD 33 to today. A year counter, a church counter
and one fact card per split run alongside it. It ends with a "45,000+ denominations" reveal
and a comment prompt.

## Run

```bash
npm i
npm run dev                       # Remotion Studio
npx remotion render EveryChristianChurch out/every-christian-church.mp4
```

## Edit

| What | Where |
| --- | --- |
| Branches (name, parent, start year, column, colour) | `src/data.ts` → `BRANCHES` |
| On-screen cards (title, fact, major/minor) | `src/data.ts` → `EVENTS` |
| Pacing (slot lengths, intro/outro length) and tree layout / time scale | `src/timeline.ts` |
| Tree, leaf labels | `src/components/Tree.tsx` |
| Year + church counter, fact cards | `src/components/Hud.tsx` |
| Intro / outro copy | `src/scenes/Intro.tsx`, `src/scenes/Outro.tsx` |

Adding a branch means one entry in `BRANCHES` plus one in `EVENTS`. The length of the video
is recalculated automatically. Lanes are columns 0–24, so moving branches around means
renumbering `lane`.

## Notes

- The genealogy is simplified: each church hangs off the tradition it most directly came from.
- The 45,000 figure is the Center for the Study of Global Christianity estimate. It counts
  denominations very broadly.
- Fonts (Oswald, Inter; SIL OFL) are self-hosted in `public/fonts`, so renders work offline.

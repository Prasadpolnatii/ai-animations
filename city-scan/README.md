# City scan

A 20-second cinematic 3D film of a real neighborhood, made in code. A scanner searches
Midtown Manhattan at night for one missing person. The hero landmark is the Empire State Building.

Remotion + React Three Fiber, 1920x1080, 30 fps. Every frame depends only on the frame number.

## Run it

```bash
npm install
npm run city         # builds public/city from the saved map data (about 5 seconds)
npm run dev          # Remotion Studio
npm run check-path   # proves the camera never enters a building
npm run preview      # out/preview.mp4, 768x432
npm run final        # out/final.mp4, 1920x1080
npx remotion still CityScan out/still.png --frame=212
```

`preview` and `final` render in small chunks and keep finished frames in `out/`, so you can stop and run them again.
To start over after a change, delete `out/preview` or `out/final`.
On a computer with a graphics card, set `Config.setChromiumOpenGlRenderer("angle")` in `remotion.config.ts`.

## Use another place

Edit `place.config.json` (map area, surrounding area, landmark), delete `data/raw`, then run
`npm run map` and `npm run city`. The camera keys in `src/film/camera.ts` are in meters from the landmark.
`streetRun` is the street that gets shop signs, lamps and people. The last window is set in `src/film/target.ts`.

## Credits

Map data © OpenStreetMap contributors, available under the
[Open Database License](https://www.openstreetmap.org/copyright). Any film made with it must show this credit.

Based on the "Jakarta, Rebuilt in Code" guide by @zaldintech.

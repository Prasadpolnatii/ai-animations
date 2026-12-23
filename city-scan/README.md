# City scan

A 20-second cinematic 3D film of a real neighborhood, made in code. A scanner searches
Midtown Manhattan at night for one missing person. The hero landmark is the Empire State Building.

Remotion + React Three Fiber, 1920x1080, 30 fps. Every frame depends only on the frame number.

## Run it

```bash
npm install
npm run city   # builds public/city from the saved map data (about 5 seconds)
npm run dev    # Remotion Studio
npx remotion still CityScan out/still.png --frame=118
```

On a computer with a graphics card, add `--gl=angle` to `still` and `render`. The default works without one, but is slower.

## Use another place

Edit `place.config.json` (map area, surrounding area, landmark), delete `data/raw`, then run
`npm run map` and `npm run city`. The camera keys in `src/film/camera.ts` are in meters from the landmark.

## Credits

Map data © OpenStreetMap contributors, available under the
[Open Database License](https://www.openstreetmap.org/copyright). Any film made with it must show this credit.

Based on the "Jakarta, Rebuilt in Code" guide by @zaldintech.

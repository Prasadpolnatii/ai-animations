# Hero Eats 🦸‍♂️🍛

A kid-friendly demo food delivery app where superheroes race each other to deliver your order.

**Flow:** enter your name → pick food (biryani, mandi, fried rice, burgers, fried chicken, fries, pizza) → pick one hero **or two for Hero vs Hero** → watch the animated delivery race with live commentary, speed boosts and confetti.

## Run it

```bash
cd hero-eats
npm install
npm run dev            # http://localhost:5173
npm run build          # normal production build in dist/
npm run build:single   # one self-contained HTML file in dist-single/
```

## Customize

Everything content-related is in [`src/data.js`](src/data.js):

- `HEROES`: names, colors, catchphrases, stats, boost words
- `RESTAURANTS` / `MENU`: restaurants, dishes, emoji, prices, spice level
- `FUNNY_PAUSES`: the silly reasons a hero slows down mid-race

**Food photos** live in `src/assets/food/<dish-id>.webp`. To replace or add one, drop an image
(png/jpg/webp, any size) named by dish id into `photos-raw/` and run `npm run photos`. It crops to 4:3,
resizes to 480×360 and compresses to WebP. Dishes without a photo show their emoji instead.

The heroes are drawn in SVG in [`src/components/HeroArt.jsx`](src/components/HeroArt.jsx).

## Structure

| File | What it does |
| --- | --- |
| `src/App.jsx` | Screen flow, cart, hero picks, sound toggle |
| `src/components/Splash.jsx` | Title screen with the hero line-up |
| `src/components/Menu.jsx` | Restaurant filter, food cards, cart bar and order sheet |
| `src/components/HeroSelect.jsx` | One Hero / Hero vs Hero picker with stat bars |
| `src/components/Delivery.jsx` | VS intro, 3-2-1 countdown, race simulation, result screen |
| `src/components/Skyline.jsx`, `Confetti.jsx` | Night-city lane art and confetti canvas |
| `src/sound.js` | Synthesized sound effects (Web Audio, no audio files) |

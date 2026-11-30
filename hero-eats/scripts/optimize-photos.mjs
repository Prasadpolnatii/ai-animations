// Drop food images into hero-eats/photos-raw/ named by dish id (e.g. chk-biryani.png),
// then run `npm run photos`. Each one is cropped to 4:3, resized to 480x360 and saved
// as a small WebP in src/assets/food/, which the app picks up automatically.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';

const RAW = 'photos-raw';
const OUT = 'src/assets/food';
const files = readdirSync(RAW).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
const ids = [];

for (const f of files) {
  const id = f.replace(/\.[^.]+$/, '').toLowerCase();
  await sharp(`${RAW}/${f}`)
    .resize(480, 360, { fit: 'cover', position: 'attention' })
    .webp({ quality: 74 })
    .toFile(`${OUT}/${id}.webp`);
  ids.push(id);
  console.log(`✔ ${f} → ${OUT}/${id}.webp`);
}

// Your own images replace any Wikimedia photo, so drop that photo's credit line.
const creditsPath = `${OUT}/credits.json`;
if (existsSync(creditsPath)) {
  const credits = JSON.parse(readFileSync(creditsPath, 'utf8')).filter((c) => !ids.includes(c.id));
  writeFileSync(creditsPath, `${JSON.stringify(credits, null, 1)}\n`);
}
console.log(`Done: ${ids.length} photo(s).`);

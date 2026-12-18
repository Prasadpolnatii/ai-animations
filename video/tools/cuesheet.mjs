// Write a reel's cue sheet (scene cuts, silent drops, every SFX clip with role/start/end) for tools/audio_audit.py.
// Usage: node tools/cuesheet.mjs src/edenB/EdenBReel.tsx out/cues.json [ExportName=AUDIO_CUES]
// The reel file is bundled with esbuild and imported in Node, so keep its import-time code side-effect free.
import {build} from 'esbuild';
import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [file, out, name = 'AUDIO_CUES'] = process.argv.slice(2);
if (!file || !out) {
	console.error('usage: node tools/cuesheet.mjs <reel.tsx> <out.json> [ExportName]');
	process.exit(2);
}
const dir = mkdtempSync(join(tmpdir(), 'cues-'));
const bundle = join(dir, 'cues.mjs');
await build({
	stdin: {contents: `export {${name}} from ${JSON.stringify(resolve(file))};`, resolveDir: process.cwd(), loader: 'ts'},
	bundle: true,
	platform: 'node',
	format: 'esm',
	outfile: bundle,
	logLevel: 'error',
	jsx: 'automatic',
	loader: {'.png': 'empty', '.jpg': 'empty', '.svg': 'empty', '.css': 'empty', '.ttf': 'empty', '.woff2': 'empty'},
	banner: {js: "import {createRequire} from 'module'; const require = createRequire(import.meta.url);"},
});
const mod = await import(pathToFileURL(bundle).href);
if (!mod[name]) {
	console.error(`${file} has no export ${name}`);
	process.exit(2);
}
writeFileSync(out, JSON.stringify(mod[name], null, 1));
console.log(`${out}: ${mod[name].clips.length} clips, ${mod[name].cuts_s.length} cuts, ${mod[name].drops_s.length} drops`);

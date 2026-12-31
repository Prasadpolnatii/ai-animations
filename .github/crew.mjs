// One of up to twenty computers that draw a film together. It stays, takes the next small piece from the common list, stores it and
// takes another one until none is left. So a fast computer draws more of the film and a slow one less, and each sets itself up only once.
//
// There is no server between them: to take a piece means to store a note with the name of the piece. GitHub refuses a second note with the same name,
// except when several arrive in the same moment. So everybody looks again a little later: the oldest note counts.
//
// .github/render.json: { "film", "width", "words": false, "computers": 20,
//   "pieces": 128,        the film is cut into so many pieces of equal work (scripts/split.py) ...
//   "parts": 3,           ... and each of them into so many parts (optional)
//   "backwards": true,    from the end of the film to its beginning (optional: while another run still draws from the beginning)
//   "before": [RUN],      runs whose finished pieces ("piece-NN", cut in the same way) are not drawn again (optional) ...
//   "again": [[0, 152]] } ... except where they show these pictures (optional)
import { DefaultArtifactClient } from '@actions/artifact';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.env.GITHUB_WORKSPACE, me = process.argv[2], order = JSON.parse(readFileSync(path.join(root, '.github/render.json'), 'utf8'));
const { film, width, pieces, parts = 1, backwards = false, before = [], again = [] } = order, home = path.join(root, film), out = path.join(home, 'out', String(width));
const cpu = os.cpus()[0].model.replace(/\((R|TM)\)|CPU|Processor|\d+-Core|@.*/g, '').replace(/\s+/g, ' ').trim();
const store = new DefaultArtifactClient(), keep = { retentionDays: 1, compressionLevel: 0 }, minutes = (t) => ((Date.now() - t) / 60000).toFixed(1);

const list = JSON.parse(execFileSync('python3', [path.join(home, 'scripts/split.py'), String(pieces)], { encoding: 'utf8' })).flatMap(({ n, from, to }) => {
  const count = to - from + 1, k = Math.min(parts, count), cut = (i) => from + Math.round((count * i) / k);
  return Array.from({ length: k }, (_, i) => ({ whole: n, n: k > 1 ? n + 'abcdefgh'[i] : n, from: cut(i), to: cut(i + 1) - 1 }));
});
if (backwards) list.reverse();

/** Clothes are simulated on every computer. They have to fall in exactly the same way everywhere, or a cloak jumps where two pieces meet: these sums prove it. */
function clothes() {
  const folder = path.join(home, 'cache');
  try { return readdirSync(folder).filter((f) => /tunic|over|whole|belt/.test(f)).sort().map((f) => `${f.replace('.mesh', '')} ${createHash('sha256').update(readFileSync(path.join(folder, f))).digest('hex').slice(0, 12)}`); } catch { return []; }
}

/** The pieces that an earlier run has finished. */
async function finished(run) {
  const names = [];
  for (let page = 1; ; page++) {
    const answer = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions/runs/${run}/artifacts?per_page=100&page=${page}`, { headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' } });
    if (!answer.ok) { console.log(`run ${run}: GitHub answers ${answer.status}`); return names; }
    const { artifacts } = await answer.json();
    names.push(...artifacts.map((a) => a.name));
    if (artifacts.length < 100) return names;
  }
}

/** Is this piece mine? */
async function take(piece) {
  const folder = path.join(os.tmpdir(), 'notes'), note = path.join(folder, `${piece.n}.txt`);
  mkdirSync(folder, { recursive: true });
  writeFileSync(note, `computer ${me}, ${cpu}, ${new Date().toISOString()}\n`);
  try {
    const { id } = await store.uploadArtifact(`taken-${piece.n}`, [note], folder, keep);
    await new Promise((done) => setTimeout(done, 3000));
    return !(await store.listArtifacts()).artifacts.some((a) => a.name === `taken-${piece.n}` && a.id < id);
  } catch (e) { console.log(`${piece.n}: ${String(e.message).slice(0, 120)}`); return false; }
}

const tried = new Set(), start = Date.now();
let mine = 0, pictures = 0, work = 0;
console.log(`computer ${me}: ${cpu}; ${list.length} pieces in the list`);
for (;;) {
  const taken = new Set((await store.listArtifacts()).artifacts.map((a) => a.name)), old = new Set((await Promise.all(before.map(finished))).flat());
  const free = list.filter((p) => !tried.has(p.n) && !taken.has(`taken-${p.n}`) && (again.some(([a, b]) => p.from <= b && p.to >= a) || (!old.has(`piece-${p.whole}`) && !old.has(`piece-${p.n}`))));
  if (!free.length) break;
  const piece = free[tried.size ? 0 : Math.min(free.length, Number(me)) - 1];        // all begin at the same time: each with another piece
  tried.add(piece.n);
  if (!(await take(piece))) continue;
  const t = Date.now(), draw = () => spawnSync('bash', ['scripts/piece.sh', String(width), String(piece.from), String(piece.to)], { cwd: home, stdio: 'inherit', env: { ...process.env, PLAIN: '1' } }).status === 0;
  if (!draw() && !draw()) throw new Error(`piece ${piece.n} (pictures ${piece.from} to ${piece.to}) could not be drawn`);
  const count = piece.to - piece.from + 1, video = path.join(out, 'film', `${String(piece.from).padStart(5, '0')}.mp4`), who = path.join(out, 'film', 'who.txt');
  mine++; pictures += count; work += Date.now() - t;
  writeFileSync(who, [piece.n, me, cpu, count, ((Date.now() - t) / 1000).toFixed(0), new Date().toISOString()].join('\t') + '\n' + clothes().join('\n') + '\n');
  try { await store.uploadArtifact(`piece-${piece.n}`, [video, who], path.join(out, 'film'), keep); } catch (e) { console.log(`piece ${piece.n}: ${String(e.message).slice(0, 160)}`); await store.uploadArtifact(`piece-${piece.n}-${me}`, [video, who], path.join(out, 'film'), keep); }
  rmSync(path.join(out, 'pictures'), { recursive: true, force: true }); rmSync(video);
  console.log(`piece ${piece.n}, pictures ${piece.from} to ${piece.to}: ${minutes(t)} min. So far ${mine} pieces, ${pictures} pictures, ${(work / 1000 / pictures).toFixed(1)} s for each`);
}
console.log(`computer ${me} (${cpu}) has drawn ${mine} pieces, ${pictures} pictures in ${minutes(start)} min`);

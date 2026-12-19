// Word-accurate timing for every narration beat.
//
// 1. Transcribes public/vo/ep/<beat>.wav with whisper.cpp (token-level DTW timestamps).
// 2. Aligns the recognised words to the SCRIPT words (dynamic programming), so a
//    cue like word("c1_05", "Pompey") always resolves, even if whisper misspells it
//    or writes "63" for "sixty-three". Unmatched words are interpolated.
// 3. Writes src/data/words.json: { beatId: { dur, words: [{ w, s, e }] } } (seconds).
//
// Usage: node scripts/align_words.mjs <tmp_dir> [beat_id ...]
// Re-run after replacing the narration (e.g. the final ElevenLabs takes).
import { transcribe, toCaptions } from "@remotion/install-whisper-cpp";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const tmp = process.argv[2];
const only = new Set(process.argv.slice(3));
if (!tmp) throw new Error("usage: align_words.mjs <tmp_dir> [beat ...]");
fs.mkdirSync(tmp, { recursive: true });

const ep = JSON.parse(fs.readFileSync(path.join(root, "scripts/episode.json"), "utf8"));
const outFile = path.join(root, "src/data/words.json");
const out = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {};

const norm = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']/g, "");
const tokenize = (text) =>
  text
    .replace(/\.\.\./g, " ")
    .split(/[\s—–-]+/)
    .map((w) => w.trim())
    .filter((w) => norm(w).length > 0);

// Levenshtein similarity in [0, 1].
const sim = (a, b) => {
  if (a === b) return 1;
  const m = a.length, n = b.length;
  if (!m || !n) return 0;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return 1 - d[m][n] / Math.max(m, n);
};

const align = (script, heard) => {
  // Needleman-Wunsch: match score from similarity, gaps cost 0.4.
  const m = script.length, n = heard.length, G = -0.4;
  const S = Array.from({ length: m + 1 }, () => new Float64Array(n + 1));
  const B = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1));
  for (let i = 1; i <= m; i++) { S[i][0] = i * G; B[i][0] = 1; }
  for (let j = 1; j <= n; j++) { S[0][j] = j * G; B[0][j] = 2; }
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      const s = sim(norm(script[i - 1]), norm(heard[j - 1].text));
      const diag = S[i - 1][j - 1] + (s > 0.5 ? s : s - 1);
      const up = S[i - 1][j] + G, left = S[i][j - 1] + G;
      if (diag >= up && diag >= left) { S[i][j] = diag; B[i][j] = 0; }
      else if (up >= left) { S[i][j] = up; B[i][j] = 1; }
      else { S[i][j] = left; B[i][j] = 2; }
    }
  const match = new Array(m).fill(-1);
  for (let i = m, j = n; i > 0 || j > 0; ) {
    const b = B[i][j];
    if (i > 0 && j > 0 && b === 0) {
      if (sim(norm(script[i - 1]), norm(heard[j - 1].text)) > 0.5) match[i - 1] = j - 1;
      i--; j--;
    } else if (i > 0 && (j === 0 || b === 1)) i--;
    else j--;
  }
  return match;
};

const wavDur = (f) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

for (const ch of ep.chapters) {
  for (const beat of ch.beats) {
    if (only.size && !only.has(beat.id)) continue;
    const src = path.join(root, "public/vo/ep", `${beat.id}.wav`);
    if (!fs.existsSync(src)) { console.warn("missing", src); continue; }
    const wav16 = path.join(tmp, `${beat.id}.16k.wav`);
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", src, "-ar", "16000", "-ac", "1", wav16]);
    const res = await transcribe({
      inputPath: wav16,
      whisperPath: path.join(root, "whisper.cpp"),
      whisperCppVersion: "1.7.6",
      model: process.env.WHISPER_MODEL ?? "small.en",
      tokenLevelTimestamps: true,
      splitOnWord: true,
      additionalArgs: [["--threads", "4"], ["--beam-size", "1"], ["--best-of", "1"]],
    });
    const { captions } = toCaptions({ whisperCppOutput: res });
    const heard = captions
      .map((c) => ({ text: c.text.trim(), s: c.startMs / 1000, e: c.endMs / 1000 }))
      .filter((c) => norm(c.text).length > 0);
    const words = tokenize(beat.text);
    const match = align(words, heard);
    const dur = wavDur(src);
    const timed = words.map((w, i) => (match[i] >= 0 ? { w, s: heard[match[i]].s, e: heard[match[i]].e } : { w, s: NaN, e: NaN }));
    // Interpolate unmatched words between their matched neighbours.
    for (let i = 0; i < timed.length; i++) {
      if (!Number.isNaN(timed[i].s)) continue;
      let a = i - 1; while (a >= 0 && Number.isNaN(timed[a].s)) a--;
      let b = i + 1; while (b < timed.length && Number.isNaN(timed[b].s)) b++;
      const t0 = a >= 0 ? timed[a].e : 0.05;
      const t1 = b < timed.length ? timed[b].s : dur - 0.1;
      const k = b - a;
      for (let j = a + 1; j < b; j++) {
        timed[j].s = t0 + ((j - a - 1) / Math.max(1, k - 1)) * (t1 - t0);
        timed[j].e = t0 + ((j - a) / Math.max(1, k - 1)) * (t1 - t0);
      }
      i = b - 1;
    }
    out[beat.id] = {
      dur: Number(dur.toFixed(3)),
      words: timed.map((t) => ({ w: t.w.replace(/[^\p{L}\p{N}'’-]/gu, ""), s: Number(t.s.toFixed(3)), e: Number(t.e.toFixed(3)) })),
    };
    const matched = match.filter((x) => x >= 0).length;
    console.log(beat.id, `${matched}/${words.length} matched`, dur.toFixed(2) + "s");
    fs.writeFileSync(outFile, JSON.stringify(out));
  }
}

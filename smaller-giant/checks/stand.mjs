// How long does every line of a title stand still and whole, between its last letter landing and its first letter breaking?   node checks/stand.mjs
import { readFileSync } from "node:fs"; import { createRequire } from "node:module";
const at = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), need = createRequire(new URL("../src/Words.tsx", import.meta.url)), ts = need("typescript");
const js = ts.transpileModule(at("src/Words.tsx"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
const stub = new Proxy(() => stub, { get: () => stub }), out = {}; new Function("exports", "require", js)(out, (n) => (n.includes("score.json") ? { default: JSON.parse(at("src/score.json")), ...JSON.parse(at("src/score.json")) } : stub));
let short = 0;
for (const t of out.TITLES) for (const [i, r] of t.rows.entries()) { const a = r.at ?? t.from, n = r.text.length, step = r.quick ? 0.008 : Math.min(0.03, 0.26 / n), whole = t.from === 0 ? 0 : Math.max(a + (n - 1 + (t.stands ? 0 : 0.8)) * step + (t.stands ? 0.35 : i ? 0.2 : 0.15), r.count ? a + r.count[2] : 0), breaks = t.stands ? t.to - 0.26 : t.loop ? t.to : t.swap ? t.to - 0.05 : t.to - 0.3; short += breaks - whole < 0.25; console.log(`${(breaks - whole).toFixed(2).padStart(6)} s  ${breaks - whole < 0.25 ? "SHORT" : "     "}  ${r.text.padEnd(14)} comes ${a.toFixed(2)}, whole ${whole.toFixed(2)}, breaks ${breaks.toFixed(2)}, gone ${t.to.toFixed(2)}`); }
if (short) process.exit(1);

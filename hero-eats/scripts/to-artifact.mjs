// Turns the single-file build into a body fragment (no <html>/<head>/<body> wrappers)
// so it can be published as a claude.ai artifact page.
import { readFileSync, writeFileSync } from 'node:fs';

const html = readFileSync('dist-single/index.html', 'utf8');
const head = html.match(/<head>([\s\S]*)<\/head>/)[1]
  .replace(/<meta charset[^>]*>/i, '')
  .replace(/<meta name="viewport"[^>]*>/i, '');
const body = html.match(/<body>([\s\S]*)<\/body>/)[1];
writeFileSync('dist-single/hero-eats.html', `${head.trim()}\n${body.trim()}\n`);
console.log('wrote dist-single/hero-eats.html');

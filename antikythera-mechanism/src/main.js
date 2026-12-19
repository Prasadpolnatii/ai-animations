// Entry point: builds every shot from the C++ generator, then plays the film in
// sync with the C++-synthesised soundtrack — or, in capture mode, renders any
// frame on demand for the offline MP4 encoder (scripts/render.mjs).
import * as THREE from 'three';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/800.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/inter/600.css';
import { loadWorld } from './wasm.js';
import { smooth } from './util.js';
import { drawOverlay, projectLabels } from './overlay.js';
import { createMechanism } from './shots/mechanism.js';
import { createGlobe } from './shots/globe.js';
import { createMap } from './shots/map.js';
import { createWreck } from './shots/wreck.js';
import { createXray } from './shots/xray.js';
import { createEclipse } from './shots/eclipse.js';

const params = new URLSearchParams(location.search);
const OUT_W = Number(params.get('w') || 720);
const OUT_H = Math.round((OUT_W * 16) / 9);
const FPS = 30;

const out = document.getElementById('out');
out.width = OUT_W;
out.height = OUT_H;
const ctx = out.getContext('2d');
const status = document.getElementById('status');
const say = (m) => status && (status.textContent = m);

async function boot() {
  say('Loading fonts…');
  await Promise.all(
    ['700 40px "Playfair Display"', '800 40px "Playfair Display"', 'italic 400 40px "Playfair Display"', '700 40px "Barlow Condensed"', '800 40px Inter', '600 40px Inter'].map((f) =>
      document.fonts.load(f, 'AΩ')
    )
  );
  say('Compiling C++ world (WebAssembly)…');
  const W = await loadWorld('world.wasm');
  const T = W.timeline;

  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(OUT_W, OUT_H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;

  say('Rasterising coastlines in C++…');
  const globe = await createGlobe(W);
  const map = await createMap(W);
  say('Cutting gears, building the wreck…');
  const mech = createMechanism(W, T, renderer);
  const wreck = createWreck(W);
  const xray = createXray(W, T);
  const eclipse = createEclipse(W, T);

  const impls = [mech.hook, globe, map, wreck, xray, mech.mech, mech.saros, eclipse, mech.outro];
  const shots = T.shots.map((s) => ({ ...s, impl: impls[s.id] }));
  for (const s of shots) {
    s.impl.camera.aspect = 9 / 16;
    s.impl.camera.updateProjectionMatrix();
  }
  // compile all shaders up front so the first frame of each shot is not slow
  for (const s of shots) {
    s.impl.update(s.start + 0.5, s.start, s.end);
    renderer.compile(s.impl.scene, s.impl.camera);
  }

  const half = T.xfade / 2;
  function renderFrame(t) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, OUT_W, OUT_H);
    let labels = [];
    const active = shots.filter((s) => t >= s.start - half && t < s.end + half);
    active.forEach((s, i) => {
      const w = i === 0 ? 1 : smooth(s.start - half, s.start + half, t);
      s.impl.update(t, s.start, s.end);
      s.impl.camera.updateMatrixWorld();
      renderer.render(s.impl.scene, s.impl.camera);
      ctx.globalAlpha = w;
      ctx.drawImage(glCanvas, 0, 0);
      if (s.impl.labels) {
        // labels belong to the shot that dominates the dissolve
        const own = active.length > 1 ? (i === 0 ? 1 - smooth(active[1].start - half, active[1].start + half, t) : w) : 1;
        labels = labels.concat(projectLabels(s.impl.labels(t, s.start, s.end), s.impl.camera, own));
      }
    });
    ctx.globalAlpha = 1;
    drawOverlay(ctx, t, labels, Math.round(t * FPS), T.duration);
  }

  // ---- offline capture API (used by scripts/render.mjs)
  window.__film = {
    duration: T.duration,
    fps: FPS,
    render(t) {
      renderFrame(t);
      return out.toDataURL('image/jpeg', 0.93);
    },
  };

  // ---- interactive playback
  const audio = new Audio('soundtrack.wav');
  audio.preload = 'auto';
  let playing = false;
  let still = params.has('t') ? Number(params.get('t')) : 0.0;
  renderFrame(still || 1.2);
  const startBtn = document.getElementById('start');
  say('');
  if (params.has('capture')) {
    startBtn.remove();
    window.__ready = true;
    return;
  }
  startBtn.hidden = false;
  const play = () => {
    startBtn.hidden = true;
    if (audio.ended || audio.currentTime >= T.duration - 0.05) audio.currentTime = 0;
    audio.play();
    playing = true;
    requestAnimationFrame(loop);
  };
  startBtn.onclick = play;
  function loop() {
    if (!playing) return;
    const t = audio.currentTime;
    renderFrame(Math.min(t, T.duration - 0.001));
    if (audio.ended || t >= T.duration) {
      playing = false;
      startBtn.textContent = '↻ Replay';
      startBtn.hidden = false;
      return;
    }
    requestAnimationFrame(loop);
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (playing) { audio.pause(); playing = false; } else play();
    } else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
      audio.currentTime = Math.max(0, Math.min(T.duration, audio.currentTime + (e.code === 'ArrowRight' ? 5 : -5)));
      if (!playing) renderFrame(audio.currentTime);
    }
  });
  window.__ready = true;
}

boot().catch((e) => {
  console.error(e);
  say('Error: ' + e.message);
});

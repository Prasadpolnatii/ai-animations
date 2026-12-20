// 2D compositing layer: captions, titles, 3D-anchored labels, ruler, grade,
// vignette and film grain. Drawn in a 1080×1920 design space and scaled.
import { CAPTIONS, TITLES, FOOTNOTES, QUOTES, CREDITS, HANDLE } from './story.js';
import { clamp, smooth, easeOut, rng } from './util.js';

const DW = 1080, DH = 1920;
// channel layout (measured from the channel's previous videos)
const CAPTION_Y = 1400, HANDLE_Y = 1530, FOOT_Y = 1400, CREDIT_Y = 1668;
const GOLD = '#f4b942';
const CREAM = '#f3ead8';

const grain = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  const r = rng(99);
  for (let i = 0; i < 256 * 256; i++) {
    const v = (r() * 255) | 0;
    img.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  return c;
})();

function fade(t, t0, t1, fin = 0.35, fout = 0.3) {
  return Math.min(smooth(t0, t0 + fin, t), 1 - smooth(t1 - fout, t1, t));
}

function captionAt(t) {
  for (let i = 0; i < CAPTIONS.length - 1; i++) {
    const [t0, text] = CAPTIONS[i];
    const t1 = CAPTIONS[i + 1][0];
    if (t >= t0 && t < t1 && text) return { text, t0, t1 };
  }
  return null;
}

/** draw "WORDS [GOLD] WORDS" centred at (x,y), auto-fit to maxW */
function richLine(ctx, text, x, y, size, maxW) {
  const parts = text.split(/(\[[^\]]+\])/).filter(Boolean).map((p) => (p.startsWith('[') ? { s: p.slice(1, -1), gold: true } : { s: p, gold: false }));
  let font = (sz) => `700 ${sz}px "Barlow Condensed"`;
  ctx.font = font(size);
  let w = parts.reduce((a, p) => a + ctx.measureText(p.s).width, 0);
  if (w > maxW) {
    size *= maxW / w;
    ctx.font = font(size);
    w = maxW;
  }
  let cx = x - w / 2;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  for (const p of parts) {
    // dark outline first, so captions stay readable over bright scenes
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(10,8,6,0.55)';
    ctx.strokeText(p.s, cx, y);
    ctx.restore();
    ctx.fillStyle = p.gold ? GOLD : '#ffffff';
    ctx.fillText(p.s, cx, y);
    cx += ctx.measureText(p.s).width;
  }
}

function drawCaption(ctx, t) {
  const c = captionAt(t);
  if (!c) return;
  const a = fade(t, c.t0, c.t1, 0.12, 0.14);
  const pop = 0.9 + 0.1 * easeOut((t - c.t0) / 0.18);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(DW / 2, CAPTION_Y);
  ctx.scale(pop, pop);
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 4;
  ctx.letterSpacing = '1px';
  richLine(ctx, c.text, 0, 0, 88, 940);
  ctx.restore();
}

function drawTitles(ctx, t) {
  for (const T of TITLES) {
    if (t < T.t0 || t > T.t1) continue;
    const a = fade(t, T.t0, T.t1, 0.5, 0.4);
    const rise = (1 - easeOut((t - T.t0) / 0.8)) * 30;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 24;
    let big = T.big;
    if (T.count) {
      const n = Math.round(T.count.from + (T.count.to - T.count.from) * easeOut((t - T.t0) / (T.count.dur || 1.1)));
      big = T.count.plain ? String(n) : n.toLocaleString('en-US');
    }
    const gold = T.kind === 'gold';
    const bigSize = gold ? (big.length > 9 ? 104 : 140) : 100;
    const yBig = 340 + rise;
    if (T.small) {
      ctx.font = gold ? '800 54px Inter' : '800 32px Inter';
      ctx.letterSpacing = gold ? '1px' : '9px';
      ctx.fillStyle = gold ? '#ffffff' : GOLD;
      const ySmall = gold && !T.smallBelow ? yBig - bigSize * 0.92 : yBig + (gold ? 72 : 78);
      const sw = ctx.measureText(T.small).width;
      if (sw > 960) {
        ctx.save();
        ctx.translate(DW / 2, ySmall);
        ctx.scale(960 / sw, 960 / sw);
        ctx.fillText(T.small, 0, 0);
        ctx.restore();
      } else ctx.fillText(T.small, DW / 2, ySmall);
    }
    ctx.letterSpacing = '0px';
    ctx.font = `700 ${bigSize}px "Playfair Display"`;
    if (gold) {
      const grd = ctx.createLinearGradient(0, yBig - bigSize, 0, yBig);
      grd.addColorStop(0, '#ffd98a');
      grd.addColorStop(1, '#e8a332');
      ctx.fillStyle = grd;
    } else ctx.fillStyle = CREAM;
    // fit width
    const w = ctx.measureText(big).width;
    if (w > 980) {
      ctx.translate(DW / 2, yBig);
      ctx.scale(980 / w, 980 / w);
      ctx.fillText(big, 0, 0);
    } else ctx.fillText(big, DW / 2, yBig);
    ctx.restore();
  }
  for (const F of FOOTNOTES) {
    if (t < F.t0 || t > F.t1) continue;
    ctx.save();
    ctx.globalAlpha = fade(t, F.t0, F.t1, 0.6, 0.4) * 0.9;
    ctx.font = '400 46px "EB Garamond"';
    ctx.fillStyle = '#cfcac2';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 16;
    ctx.fillText(F.text, DW / 2, F.y || FOOT_Y);
    ctx.restore();
  }
}

function drawQuotes(ctx, t) {
  for (const Q of QUOTES) {
    if (t < Q.t0 || t > Q.t1) continue;
    const a = fade(t, Q.t0, Q.t1, 0.5, 0.4);
    ctx.save();
    ctx.globalAlpha = a;
    // dim the picture, then a soft dark panel behind the text
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, DW, DH);
    const g = ctx.createRadialGradient(DW / 2, 900, 50, DW / 2, 900, 640);
    g.addColorStop(0, 'rgba(0,0,0,0.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 300, DW, 1200);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 20;
    ctx.font = 'italic 400 70px "Playfair Display"';
    ctx.fillStyle = CREAM;
    const y0 = 760 + (1 - easeOut((t - Q.t0) / 0.8)) * 24;
    Q.lines.forEach((l, i) => {
      const li = clamp((t - Q.t0 - i * 0.18) / 0.4);
      ctx.globalAlpha = a * li;
      ctx.fillText(l, DW / 2, y0 + i * 92);
    });
    ctx.globalAlpha = a * clamp((t - Q.t0 - 0.9) / 0.4);
    ctx.font = '800 36px Inter';
    ctx.letterSpacing = '10px';
    ctx.fillStyle = GOLD;
    ctx.fillText(Q.cite, DW / 2, y0 + Q.lines.length * 92 + 40);
    ctx.restore();
  }
}

function drawCircle(ctx, L) {
  // a hand-drawn marker ellipse around the projected target
  const { x, y } = L.screen;
  const rx = Math.abs(L.cornerScreen.x - x) * 1.25 + 20, ry = Math.abs(L.cornerScreen.y - y) * 1.2 + 20;
  ctx.save();
  ctx.globalAlpha = clamp(L.alpha);
  ctx.strokeStyle = '#e0352b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  const n = 80, end = Math.floor(n * 1.12 * L.progress);
  for (let i = 0; i <= end; i++) {
    const a = -2.2 + (i / n) * Math.PI * 2;
    const wob = 1 + 0.04 * Math.sin(i * 0.4) + 0.03 * (i / n);
    const px = x + Math.cos(a) * rx * wob, py = y + Math.sin(a) * ry * wob;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, L) {
  const a = clamp(L.alpha);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(120,225,255,0.9)';
  ctx.fillStyle = 'rgba(160,235,255,0.95)';
  ctx.shadowColor = 'rgba(60,200,255,0.8)';
  ctx.shadowBlur = 12;
  if (L.frame) {
    // corner brackets around the scanned object
    const w = 860, h = 820, x0 = L.x - w / 2, y0 = L.y - h / 2, c = 60;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]]) {
      ctx.moveTo(x + dx * c, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * c);
    }
    ctx.stroke();
  } else {
    ctx.font = '700 34px "Barlow Condensed"';
    ctx.letterSpacing = '4px';
    ctx.textAlign = L.align || 'center';
    ctx.fillText(L.text, L.x, L.y);
  }
  ctx.restore();
}

function drawLabel(ctx, L, t) {
  if (L.hud) return drawHud(ctx, L);
  if (L.circle) return drawCircle(ctx, L);
  const { x, y } = L.screen;
  const a = clamp(L.alpha);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 14;
  if (L.style === 'region') {
    ctx.font = '800 34px Inter';
    ctx.letterSpacing = '10px';
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.textAlign = 'center';
    ctx.fillText(L.text, x, y);
    ctx.restore();
    return;
  }
  if (L.style === 'sea') {
    ctx.font = 'italic 400 44px "Playfair Display"';
    ctx.fillStyle = 'rgba(190,225,255,0.8)';
    ctx.textAlign = 'center';
    ctx.fillText(L.text, x, y);
    ctx.restore();
    return;
  }
  const color = L.color || '#ffffff';
  // marker
  if (L.pulse) {
    for (let k = 0; k < 2; k++) {
      const ph = ((t * 0.9 + k * 0.5) % 1);
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.globalAlpha = a * (1 - ph) * 0.8;
      ctx.lineWidth = 3;
      ctx.arc(x, y, 12 + ph * 46, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = a;
  }
  ctx.beginPath();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // leader line: diagonal then underline
  const dir = L.side === 'left' ? -1 : 1;
  const draw = easeOut(clamp(L.alpha * 1.4));
  const ex = x + dir * 70 * draw, ey = y - 80 * draw;
  ctx.font = `800 ${L.big ? 54 : 46}px Inter`;
  ctx.letterSpacing = '0.5px';
  const tw = ctx.measureText(L.text).width + 20;
  const ux = ex + dir * tw * draw;
  ctx.strokeStyle = color === '#ffffff' ? 'rgba(255,255,255,0.9)' : color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + dir * 12, y - 12);
  ctx.lineTo(ex, ey);
  ctx.lineTo(ux, ey);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = dir > 0 ? 'left' : 'right';
  ctx.fillText(L.text, ex + dir * 8, ey - 14);
  if (L.sub) {
    ctx.font = '800 30px Inter';
    ctx.fillStyle = L.subColor || '#ef6a45';
    ctx.textAlign = 'center';
    ctx.fillText(L.sub, ex + dir * tw * 0.5, ey + 36);
  }
  ctx.restore();
}

function drawRuler(ctx, L) {
  const [p, q] = L.screenPts;
  const a = clamp(L.alpha);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.shadowColor = 'rgba(255,170,60,0.8)';
  ctx.shadowBlur = 12;
  const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
  const k = easeOut(a);
  const ax = mx + (p.x - mx) * k, ay = my + (p.y - my) * k, bx = mx + (q.x - mx) * k, by = my + (q.y - my) * k;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  for (const [x, y] of [[ax, ay], [bx, by]]) {
    ctx.moveTo(x, y - 20);
    ctx.lineTo(x, y + 20);
  }
  for (let i = 1; i < 4; i++) {
    const x = ax + ((bx - ax) * i) / 4, y = ay + ((by - ay) * i) / 4;
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x, y + 10);
  }
  ctx.stroke();
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.font = '800 64px "Playfair Display"';
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.fillText(L.text, mx, my + 84);
  ctx.restore();
}

export function drawOverlay(ctx, t, labels, frame, duration) {
  const s = ctx.canvas.width / DW;
  ctx.save();
  ctx.scale(s, s);
  // grade: vignette + darker top & bottom for type
  const vg = ctx.createRadialGradient(DW / 2, DH * 0.45, DH * 0.25, DW / 2, DH * 0.5, DH * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, DW, DH);
  const bg = ctx.createLinearGradient(0, DH * 0.62, 0, DH);
  bg.addColorStop(0, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, DH * 0.62, DW, DH * 0.38);
  const tg = ctx.createLinearGradient(0, 0, 0, DH * 0.28);
  tg.addColorStop(0, 'rgba(0,0,0,0.45)');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, DW, DH * 0.28);

  for (const L of labels) (L.ruler ? drawRuler : drawLabel)(ctx, L, t);
  drawTitles(ctx, t);
  drawQuotes(ctx, t);
  drawCaption(ctx, t);
  // channel handle, always under the captions
  ctx.save();
  ctx.globalAlpha = 0.82 * smooth(0.3, 0.9, t);
  ctx.font = '700 31px Inter';
  ctx.fillStyle = '#d6d6d6';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 10;
  ctx.fillText(HANDLE, DW / 2, HANDLE_Y);
  for (const C of CREDITS) {
    if (t < C.t0 || t > C.t1) continue;
    ctx.globalAlpha = fade(t, C.t0, C.t1, 0.4, 0.3) * 0.6;
    ctx.font = '500 24px Inter';
    ctx.fillStyle = '#c8c8c8';
    ctx.fillText(C.text, DW / 2, CREDIT_Y);
  }
  ctx.restore();

  // film grain
  ctx.globalAlpha = 0.035;
  ctx.globalCompositeOperation = 'overlay';
  const r = rng(frame + 1);
  const ox = (r() * 256) | 0, oy = (r() * 256) | 0;
  ctx.translate(-ox, -oy);
  const pat = ctx.createPattern(grain, 'repeat');
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, DW + 256, DH + 256);
  ctx.restore();

  // fade in / out
  const black = Math.max(1 - smooth(0, 0.5, t), smooth(duration - 0.7, duration, t));
  if (black > 0) {
    ctx.save();
    ctx.globalAlpha = black;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }
}

/** project a 3D label to design-space coordinates */
export function projectLabels(labels, camera, weight) {
  const out = [];
  for (const L of labels) {
    if (L.hud) {
      out.push({ ...L, alpha: L.alpha * weight });
      continue;
    }
    const proj = (v) => {
      const p = v.clone().project(camera);
      return { x: (p.x * 0.5 + 0.5) * DW, y: (-p.y * 0.5 + 0.5) * DH, ok: p.z < 1 && p.z > -1 };
    };
    if (L.ruler) {
      const pts = L.ruler.map(proj);
      if (pts.every((p) => p.ok)) out.push({ ...L, screenPts: pts, alpha: L.alpha * weight });
    } else {
      const sp = proj(L.pos);
      const extra = L.corner ? { cornerScreen: proj(L.corner) } : {};
      if (sp.ok) out.push({ ...L, ...extra, screen: sp, alpha: L.alpha * weight });
    }
  }
  return out;
}

// The Great Isaiah Scroll: a parchment strip (C++ scroll_mesh) unrolls off a
// length-preserving spiral. The parchment itself is a C++ texture; real
// consonantal Hebrew verses of Isaiah are lettered onto it in columns.
// Two shots: SCROLL (it unrolls) and VERSE (Isaiah 40:8 lights up).
import * as THREE from 'three';
import { lerp, prog, smooth, clamp, easeInOut, glowSprite, gradientTexture, rng } from '../util.js';

// Isaiah, consonantal text (no vowel points, as in the Qumran scrolls)
const V = {
  '1:1': 'חזון ישעיהו בן אמוץ אשר חזה על יהודה וירושלם בימי עזיהו יותם אחז יחזקיהו מלכי יהודה',
  '1:2': 'שמעו שמים והאזיני ארץ כי יהוה דבר בנים גדלתי ורוממתי והם פשעו בי',
  '1:18': 'לכו נא ונוכחה יאמר יהוה אם יהיו חטאיכם כשנים כשלג ילבינו אם יאדימו כתולע כצמר יהיו',
  '2:4': 'ושפט בין הגוים והוכיח לעמים רבים וכתתו חרבותם לאתים וחניתותיהם למזמרות לא ישא גוי אל גוי חרב ולא ילמדו עוד מלחמה',
  '6:3': 'וקרא זה אל זה ואמר קדוש קדוש קדוש יהוה צבאות מלא כל הארץ כבודו',
  '6:8': 'ואשמע את קול אדני אמר את מי אשלח ומי ילך לנו ואמר הנני שלחני',
  '7:14': 'לכן יתן אדני הוא לכם אות הנה העלמה הרה וילדת בן וקראת שמו עמנו אל',
  '9:5': 'כי ילד ילד לנו בן נתן לנו ותהי המשרה על שכמו ויקרא שמו פלא יועץ אל גבור אביעד שר שלום',
  '40:1': 'נחמו נחמו עמי יאמר אלהיכם',
  '40:3': 'קול קורא במדבר פנו דרך יהוה ישרו בערבה מסלה לאלהינו',
  '40:6': 'קול אמר קרא ואמר מה אקרא כל הבשר חציר וכל חסדו כציץ השדה',
  '40:7': 'יבש חציר נבל ציץ כי רוח יהוה נשבה בו אכן חציר העם',
  '40:8': 'יבש חציר נבל ציץ ודבר אלהינו יקום לעולם',
  '40:31': 'וקוי יהוה יחליפו כח יעלו אבר כנשרים ירוצו ולא ייגעו ילכו ולא ייעפו',
  '53:5': 'והוא מחלל מפשענו מדכא מעונתינו מוסר שלומנו עליו ובחברתו נרפא לנו',
  '53:6': 'כלנו כצאן תעינו איש לדרכו פנינו ויהוה הפגיע בו את עון כלנו',
  '55:8': 'כי לא מחשבותי מחשבותיכם ולא דרכיכם דרכי נאם יהוה',
  '60:1': 'קומי אורי כי בא אורך וכבוד יהוה עליך זרח',
};
const COLUMNS = [
  ['1:1', '1:2', '1:18', '2:4', '6:3', '6:8'],
  ['6:8', '7:14', '9:5', '1:18', '2:4'],
  ['9:5', '2:4', '6:3', '7:14', '1:2'],
  ['40:1', '40:3', '40:6', '40:7', '#40:8', '40:31', '53:5'],
  ['40:31', '53:5', '53:6', '55:8', '60:1'],
  ['53:5', '53:6', '55:8', '60:1', '40:3'],
  ['60:1', '55:8', '6:3', '7:14', '9:5'],
  ['2:4', '40:8', '53:6', '1:18', '6:8'],
];

const TW = 4096, TH = 1024, NCOL = 8;
const COL_M = 0.1365; // one column on the real scroll is about 13-14 cm
export const L = 7.34, H = 0.26, R0 = 0.012, B = 0.0022;
const SEGS = 900, ROWS = 10;

function parchmentCanvas(W) {
  const img = W.scratch(() => W.u8(W.ex.texture(2048, 512, 21, 0), 2048 * 512 * 4));
  const small = document.createElement('canvas');
  small.width = 2048;
  small.height = 512;
  small.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.buffer), 2048, 512), 0, 0);
  const c = document.createElement('canvas');
  c.width = TW;
  c.height = TH;
  const g = c.getContext('2d');
  g.drawImage(small, 0, 0, TW, TH);
  return { c, g };
}

function letter(W) {
  const base = parchmentCanvas(W);
  const { c, g } = parchmentCanvas(W);
  const r = rng(7);
  const LINE = 31, TOP = 138, BOTTOM = 890, MARGIN = 52;
  const colW = TW / NCOL;
  let verseRect = null;
  g.globalCompositeOperation = 'source-atop'; // ink only where there is parchment
  g.font = '500 29px "Frank Ruhl Libre"';
  g.direction = 'rtl';
  g.textAlign = 'right';
  g.textBaseline = 'alphabetic';
  for (let col = 0; col < NCOL; col++) {
    const x1 = col * colW + colW - MARGIN, x0 = col * colW + MARGIN, maxW = x1 - x0;
    // faint dry-point ruling
    g.strokeStyle = 'rgba(90,60,30,0.12)';
    g.lineWidth = 1;
    for (let y = TOP; y <= BOTTOM; y += LINE) {
      g.beginPath();
      g.moveTo(x0, y + 3);
      g.lineTo(x1, y + 3);
      g.stroke();
    }
    // wrap verses into lines (right-to-left)
    const lines = [];
    let cur = '', idx = 0, list = COLUMNS[col];
    const flush = () => { if (cur) lines.push({ text: cur }); cur = ''; };
    for (let guard = 0; lines.length < 30 && guard < 200; guard++) {
      const key = list[idx % list.length];
      idx++;
      const mark = key.startsWith('#');
      const words = V[key.replace('#', '')].split(' ');
      if (mark) flush();
      const start = lines.length;
      for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (g.measureText(test).width > maxW) { flush(); cur = w; } else cur = test;
      }
      if (mark) {
        flush();
        if (!verseRect) verseRect = { col, line0: start, line1: lines.length - 1 };
      }
    }
    flush();
    lines.slice(0, Math.floor((BOTTOM - TOP) / LINE) + 1).forEach((ln, i) => {
      const y = TOP + i * LINE;
      g.fillStyle = `rgba(${30 + r() * 15},${18 + r() * 10},${10 + r() * 6},${0.78 + r() * 0.15})`;
      g.save();
      g.translate(x1 + (r() - 0.5) * 3, y + (r() - 0.5) * 2);
      g.rotate((r() - 0.5) * 0.004);
      g.fillText(ln.text, 0, 0);
      g.restore();
    });
  }
  // fade some ink where the parchment is worn
  g.globalCompositeOperation = 'source-atop';
  for (let k = 0; k < 60; k++) {
    const x = r() * TW, y = r() * TH, rad = 30 + r() * 120;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, 'rgba(196,170,128,0.55)');
    grd.addColorStop(1, 'rgba(196,170,128,0)');
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const tex = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(L / (NCOL * COL_M), 1);
    t.anisotropy = 8;
    return t;
  };
  // where Isaiah 40:8 sits on the flat scroll (first repeat of the texture)
  const vr = verseRect;
  const rect = {
    x0: ((vr.col * colW + MARGIN) / TW) * NCOL * COL_M,
    x1: ((vr.col * colW + colW - MARGIN) / TW) * NCOL * COL_M,
    z0: ((TOP + vr.line0 * LINE - 26) / TH - 0.5) * H,
    z1: ((TOP + vr.line1 * LINE + 8) / TH - 0.5) * H,
  };
  return { front: tex(c), back: tex(base.c), rect };
}

export function createScroll(W, T) {
  const { ex, f32, u32 } = W;
  const scene = new THREE.Scene();
  scene.background = gradientTexture([[0, '#1a110b'], [0.6, '#0b0705'], [1, '#050302']]);

  const { front, back, rect } = letter(W);
  const nv = (SEGS + 1) * (ROWS + 1);
  const idx = u32(ex.scroll_init(SEGS, ROWS), ex.last_count());
  const geo = new THREE.BufferGeometry();
  const ib = new THREE.InterleavedBuffer(new Float32Array(nv * 8), 8).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
  geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3));
  geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 6));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const frontMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: front, roughness: 0.85, alphaTest: 0.4, side: THREE.FrontSide }));
  const backMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: back, color: 0xb8a080, roughness: 0.9, alphaTest: 0.4, side: THREE.BackSide }));
  frontMesh.castShadow = backMesh.castShadow = true;
  frontMesh.frustumCulled = backMesh.frustumCulled = false;
  scene.add(frontMesh, backMesh);
  let lastU = -1;
  function setUnroll(u) {
    if (Math.abs(u - lastU) < 1e-5) return;
    lastU = u;
    const d = W.scratch(() => f32(ex.scroll_mesh(SEGS, ROWS, L, H, u, R0, B), nv * 8));
    ib.array.set(d);
    ib.needsUpdate = true;
  }

  const table = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshStandardMaterial({ color: 0x24170f, roughness: 0.55, metalness: 0.0 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.002;
  table.receiveShadow = true;
  scene.add(table);

  // Isaiah 40:8 highlight: a warm glow sweeping right-to-left, like reading
  const hl = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uAmt: { value: 0 }, uSweep: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uAmt; uniform float uSweep; varying vec2 vUv;
        void main(){ float edge = smoothstep(0., 0.08, vUv.x)*smoothstep(1., 0.92, vUv.x)*smoothstep(0.,0.2,vUv.y)*smoothstep(1.,0.8,vUv.y);
          float sweep = smoothstep(1.0 - uSweep - 0.15, 1.0 - uSweep, vUv.x);
          gl_FragColor = vec4(vec3(1.0, 0.72, 0.3) * edge * sweep * uAmt * 1.1, 1.); }`,
    })
  );
  hl.rotation.x = -Math.PI / 2;
  hl.position.set((rect.x0 + rect.x1) / 2, 0.004, (rect.z0 + rect.z1) / 2);
  hl.scale.set(rect.x1 - rect.x0 + 0.01, rect.z1 - rect.z0 + 0.01, 1);
  scene.add(hl);

  const key = new THREE.SpotLight(0xffd8a8, 18, 4, 0.55, 0.6, 1.2);
  key.position.set(0.2, 1.4, 0.6);
  key.target.position.set(0.6, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key, key.target, new THREE.AmbientLight(0x3a2a1e, 1.0));
  const rim = new THREE.DirectionalLight(0x8aa8d8, 0.6);
  rim.position.set(1.5, 0.6, -1.5);
  scene.add(rim);
  const candle = glowSprite(0xffb060, 0.6, 0.25);
  candle.position.set(-0.45, 0.25, -0.5);
  scene.add(candle);

  const MOTES = 260;
  const mpos = new Float32Array(MOTES * 3);
  const mseed = Array.from({ length: MOTES }, (_, i) => {
    const r = rng(i + 70);
    return [r() * 2 - 0.4, r() * 0.8, r() * 1.2 - 0.6, r() * 6.28];
  });
  const mgeo = new THREE.BufferGeometry();
  mgeo.setAttribute('position', new THREE.BufferAttribute(mpos, 3));
  const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({ size: 0.004, color: 0xffe2b0, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false;
  scene.add(motes);
  const updateMotes = (t) => {
    mseed.forEach(([x, y, z, ph], i) => {
      mpos[i * 3] = x + 0.03 * Math.sin(t * 0.3 + ph);
      mpos[i * 3 + 1] = ((y + t * 0.01) % 0.8) + 0.01;
      mpos[i * 3 + 2] = z + 0.03 * Math.cos(t * 0.2 + ph);
    });
    mgeo.attributes.position.needsUpdate = true;
  };

  const camera = new THREE.PerspectiveCamera(34, 9 / 16, 0.01, 20);
  const UEND = 1.45;
  const scroll = {
    scene,
    camera,
    update(t, t0, t1) {
      const u = lerp(0.06, UEND, prog(t, T.ev.unrollStart, T.ev.unrollEnd, easeInOut));
      setUnroll(u);
      hl.material.uniforms.uAmt.value = 0;
      updateMotes(t);
      const k = prog(t, t0 - 0.3, t1 + 0.3);
      const follow = Math.min(u, 0.95);
      camera.position.set(lerp(-0.25, 0.2, k) + follow * 0.45, lerp(0.42, 0.62, k), lerp(0.5, 0.78, k));
      camera.lookAt(follow * 0.6 + 0.05, 0, lerp(0.02, -0.04, k));
      camera.up.set(0, 1, 0);
    },
    labels(t, t0) {
      const a = prog(t, t0 + 1.8, t0 + 2.3);
      return [{ pos: new THREE.Vector3(0.12, 0.02, -0.1), text: 'PARCHMENT · 17 SHEETS', alpha: a * (1 - prog(t, t0 + 5.2, t0 + 5.7)), side: 'right', dot: true }];
    },
  };

  const cx = (rect.x0 + rect.x1) / 2, cz = (rect.z0 + rect.z1) / 2;
  const verse = {
    scene,
    camera,
    update(t, t0, t1) {
      setUnroll(UEND);
      updateMotes(t);
      const k = prog(t, t0 - 0.3, T.ev.verseGlow + 0.4);
      camera.up.set(0, 0, -1);
      camera.position.set(lerp(cx + 0.35, cx, k), lerp(0.5, 0.36, k), lerp(cz + 0.45, cz + 0.02, k));
      camera.lookAt(cx, 0, lerp(cz - 0.05, cz, k));
      const g = prog(t, T.ev.verseGlow - 0.2, T.ev.verseGlow + 0.5);
      hl.material.uniforms.uAmt.value = g * (0.85 + 0.15 * Math.sin(t * 3));
      hl.material.uniforms.uSweep.value = prog(t, T.ev.verseGlow - 0.2, T.ev.verseGlow + 1.0, (x) => x) * 1.2;
    },
    labels(t) {
      const a = prog(t, T.ev.verseGlow + 0.3, T.ev.verseGlow + 0.7);
      return [{ pos: new THREE.Vector3(rect.x0, 0.005, rect.z0), text: 'ISAIAH 40:8', alpha: a, side: 'left', dot: true, color: '#ffc45a' }];
    },
  };
  return { scroll, verse };
}

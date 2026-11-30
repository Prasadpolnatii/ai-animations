import { useEffect, useRef } from 'react';

const COLORS = ['#ffd23f', '#ef2b3c', '#36c5f0', '#43d17a', '#ff8a1f', '#c77dff', '#ffffff'];

export default function Confetti({ duration = 4500 }) {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const canvas = ref.current;
    const g = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const W = () => window.innerWidth;
    const parts = Array.from({ length: 160 }, () => ({
      x: W() / 2 + (Math.random() - 0.5) * 120,
      y: window.innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 14 - 4,
      w: 6 + Math.random() * 8,
      h: 4 + Math.random() * 6,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      c: COLORS[(Math.random() * COLORS.length) | 0],
      star: Math.random() < 0.2,
    }));

    const start = performance.now();
    let raf;
    const frame = (now) => {
      const t = now - start;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.globalAlpha = Math.max(0, 1 - Math.max(0, t - duration + 1200) / 1200);
      for (const p of parts) {
        p.vy += 0.32;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.c;
        if (p.star) {
          g.font = '18px system-ui';
          g.fillText('⭐', -9, 6);
        } else {
          g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        g.restore();
      }
      if (t < duration) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [duration]);

  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}

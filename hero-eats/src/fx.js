// Little DOM effects driven by the Web Animations API.
const SPARK_COLORS = ['#ffd23f', '#ef2b3c', '#36c5f0', '#43d17a', '#ffffff', '#c77dff'];

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A burst of tiny stars where the finger/mouse tapped. */
export function sparkle(x, y, count = 7) {
  if (reducedMotion() || !document.body.animate) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'spark';
    el.textContent = i % 3 ? '✦' : '★';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = SPARK_COLORS[i % SPARK_COLORS.length];
    document.body.appendChild(el);
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const d = 28 + Math.random() * 26;
    el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.3) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1) rotate(160deg)`, opacity: 0 },
      ],
      { duration: 480 + Math.random() * 160, easing: 'cubic-bezier(.2,.8,.4,1)' },
    ).onfinish = () => el.remove();
  }
}

/** Fly a copy of `src` (an <img> or emoji) in an arc into `target`, then call onLand. */
export function flyTo(src, target, onLand) {
  if (!src || !target || reducedMotion() || !document.body.animate) {
    onLand?.();
    return;
  }
  const a = src.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const el = src.cloneNode(true);
  el.className = 'flyer';
  Object.assign(el.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.appendChild(el);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  el.animate(
    [
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 120}px) scale(0.6) rotate(-25deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(20deg)`, opacity: 0.6 },
    ],
    { duration: 720, easing: 'cubic-bezier(.45,0,.55,1)' },
  ).onfinish = () => {
    el.remove();
    onLand?.();
  };
}

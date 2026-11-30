import { useEffect, useState } from 'react';
import Splash from './components/Splash.jsx';
import Menu from './components/Menu.jsx';
import HeroSelect from './components/HeroSelect.jsx';
import Delivery from './components/Delivery.jsx';
import { setMuted, sfx } from './sound.js';
import { sparkle } from './fx.js';

const STEPS = [
  { id: 'menu', label: 'Food' },
  { id: 'heroes', label: 'Hero' },
  { id: 'delivery', label: 'Delivery' },
];

const load = (k, fallback) => {
  try {
    return localStorage.getItem(k) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable: fine */
  }
};

export default function App() {
  const [screen, setScreen] = useState('home');
  const [name, setName] = useState(() => load('hero-eats-name', ''));
  const [cart, setCart] = useState({});
  const [mode, setMode] = useState('vs');
  const [picked, setPicked] = useState(['web', 'iron']);
  const [muted, setMute] = useState(false);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    save('hero-eats-name', name);
  }, [name]);
  useEffect(() => {
    setMuted(muted);
  }, [muted]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen]);

  // Every button click: a soft click sound (unless it plays its own) and a burst of sparkles.
  useEffect(() => {
    const onClick = (e) => {
      const b = e.target.closest?.('button');
      if (!b || b.disabled) return;
      if (b.dataset.sfx !== 'custom') sfx.click();
      if (e.clientX || e.clientY) sparkle(e.clientX, e.clientY);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const [wipe, setWipe] = useState(0);
  const go = (s) => {
    sfx.swipe();
    setWipe((w) => w + 1);
    setScreen(s);
  };
  const setQty = (id, q) => setCart((c) => ({ ...c, [id]: q }));
  const stepIndex = STEPS.findIndex((s) => s.id === screen);

  return (
    <div className={`app screen-${screen}`}>
      <header className="topbar">
        {screen !== 'home' ? (
          <button
            type="button"
            className="icon-btn"
            aria-label="Go back"
            onClick={() => go(screen === 'menu' ? 'home' : screen === 'heroes' ? 'menu' : 'heroes')}
          >
            ←
          </button>
        ) : (
          <span className="mini-logo">Hero Eats</span>
        )}
        {screen !== 'home' && (
          <ol className="steps" aria-label="Order steps">
            {STEPS.map((s, i) => (
              <li key={s.id} className={i < stepIndex ? 'done' : i === stepIndex ? 'now' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
                <span className="step-num">{i < stepIndex ? '✓' : i + 1}</span>
                <span className="step-label">{s.label}</span>
              </li>
            ))}
          </ol>
        )}
        <button
          type="button"
          className="icon-btn"
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          aria-pressed={!muted}
          onClick={() => setMute((m) => !m)}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </header>

      {wipe > 0 && <div className="wipe" key={wipe} aria-hidden="true" />}

      <main key={screen} className="screen-in">
        {screen === 'home' && <Splash name={name} setName={setName} onStart={() => go('menu')} />}
        {screen === 'menu' && <Menu name={name.trim()} cart={cart} setQty={setQty} onNext={() => go('heroes')} />}
        {screen === 'heroes' && (
          <HeroSelect mode={mode} setMode={setMode} picked={picked} setPicked={setPicked} onGo={() => setScreen('delivery')} />
        )}
        {screen === 'delivery' && (
          <Delivery
            key={runKey}
            name={name.trim()}
            mode={mode}
            picked={picked}
            cart={cart}
            onRematch={() => setRunKey((k) => k + 1)}
            onOrderMore={() => {
              setCart({});
              go('menu');
            }}
            onHome={() => {
              setCart({});
              go('home');
            }}
          />
        )}
      </main>
    </div>
  );
}

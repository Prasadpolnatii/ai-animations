import HeroArt from './HeroArt.jsx';
import { HEROES, heroById } from '../data.js';
import { sfx } from '../sound.js';

const STAT_LABELS = { speed: 'Speed', strength: 'Strength', cool: 'Coolness' };

export default function HeroSelect({ mode, setMode, picked, setPicked, onGo }) {
  const toggle = (id) => {
    sfx.tap();
    if (mode === 'solo') return setPicked([id]);
    if (picked.includes(id)) return setPicked(picked.filter((p) => p !== id));
    setPicked(picked.length >= 2 ? [picked[1], id] : [...picked, id]);
  };

  const switchMode = (m) => {
    sfx.tap();
    setMode(m);
    if (m === 'solo') setPicked(picked.slice(0, 1).length ? picked.slice(0, 1) : ['web']);
  };

  const ready = mode === 'solo' ? picked.length === 1 : picked.length === 2;
  const [a, b] = picked.map(heroById);

  return (
    <section className="hero-select">
      <h2 className="screen-title">Who delivers your food?</h2>

      <div className="mode-toggle" role="radiogroup" aria-label="Delivery mode">
        <button type="button" role="radio" aria-checked={mode === 'solo'} onClick={() => switchMode('solo')}>
          🦸 One Hero
        </button>
        <button type="button" role="radio" aria-checked={mode === 'vs'} onClick={() => switchMode('vs')}>
          ⚔️ Hero vs Hero
        </button>
      </div>
      <p className="mode-hint">
        {mode === 'vs'
          ? 'Pick 2 heroes. They race across the city to your house. Who will win?'
          : 'Pick 1 hero to fly your food straight to your house.'}
      </p>

      {mode === 'vs' && (
        <div className="vs-strip panel-dark" aria-live="polite">
          <div className="vs-slot" style={{ '--c': a?.color }}>
            {a ? <HeroArt id={a.id} size={64} /> : <span className="vs-empty">?</span>}
            <span>{a ? a.name : 'Player 1'}</span>
          </div>
          <span className="vs-word">VS</span>
          <div className="vs-slot" style={{ '--c': b?.color }}>
            {b ? <HeroArt id={b.id} size={64} /> : <span className="vs-empty">?</span>}
            <span>{b ? b.name : 'Player 2'}</span>
          </div>
        </div>
      )}

      <div className="hero-grid">
        {HEROES.map((h) => {
          const idx = picked.indexOf(h.id);
          const on = idx >= 0;
          return (
            <button
              key={h.id}
              type="button"
              className={`hero-card${on ? ' picked' : ''}`}
              style={{ '--c': h.color }}
              aria-pressed={on}
              onClick={() => toggle(h.id)}
            >
              {on && <span className="pick-badge">{mode === 'vs' ? `P${idx + 1}` : 'Picked!'}</span>}
              <span className="move-badge">{h.move}</span>
              <div className="hero-card-art">
                <HeroArt id={h.id} size={104} shadow />
              </div>
              <h3>{h.name}</h3>
              <p className="power">{h.power}</p>
              <dl className="stats">
                {Object.entries(h.stats).map(([k, v]) => (
                  <div key={k} className="stat">
                    <dt>{STAT_LABELS[k]}</dt>
                    <dd>
                      <span className="bar" style={{ '--v': v / 10 }} />
                    </dd>
                  </div>
                ))}
              </dl>
            </button>
          );
        })}
      </div>

      <div className="cart-bar">
        <div className="cart-bar-inner">
          <p className="ready-text">
            {ready
              ? mode === 'vs'
                ? `${a.name} vs ${b.name}!`
                : `${a.name} is ready!`
              : mode === 'vs'
                ? `Pick ${2 - picked.length} more hero${picked.length === 1 ? '' : 'es'}`
                : 'Pick a hero'}
          </p>
          <button
            type="button"
            className="btn btn-go"
            disabled={!ready}
            onClick={() => {
              sfx.vs();
              onGo();
            }}
          >
            {mode === 'vs' ? 'Start the Race!' : 'Send My Hero!'}
          </button>
        </div>
      </div>
    </section>
  );
}

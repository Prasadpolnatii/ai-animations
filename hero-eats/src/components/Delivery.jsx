import { useEffect, useRef, useState } from 'react';
import HeroArt from './HeroArt.jsx';
import Skyline from './Skyline.jsx';
import Confetti from './Confetti.jsx';
import FoodPic from './FoodPic.jsx';
import { heroById, itemById, restaurantById, FUNNY_PAUSES } from '../data.js';
import { sfx } from '../sound.js';

const pick = (arr) => arr[(Math.random() * arr.length) | 0];

/** Where the hero sprite sits and how it tilts, per movement style. */
function poseFor(style, p, t, racing) {
  if (!racing) return { y: 0, rot: 0 };
  switch (style) {
    case 'web': {
      const s = (p * 7) % 1;
      const web = 38 - 76 * s;
      return { y: -38 + Math.sin(s * Math.PI) * 34, rot: web * 0.35, web };
    }
    case 'fly':
      return { y: -46 + Math.sin(t * 5) * 5, rot: 72, trail: true };
    case 'rocket':
      return { y: -36 + Math.sin(t * 9) * 3, rot: 48, flames: true, trail: true };
    case 'leap': {
      const v = Math.abs(Math.sin(p * Math.PI * 6));
      return { y: -v * 62, rot: Math.cos(p * Math.PI * 6) * 8, dust: v < 0.12 };
    }
    default:
      return { y: 0, rot: 0 };
  }
}

export default function Delivery({ name, mode, picked, cart, onRematch, onOrderMore, onHome }) {
  const heroes = picked.map(heroById);
  const vs = mode === 'vs';
  const [phase, setPhase] = useState('intro'); // intro → count → race → done
  const [count, setCount] = useState(3);
  const [, setFrame] = useState(0);
  const [comments, setComments] = useState([]);
  const sim = useRef(null);

  if (!sim.current) {
    sim.current = {
      t: 0,
      winner: null,
      leader: null,
      lastComment: -9,
      milestones: new Set(),
      runners: heroes.map((h, i) => ({
        hero: h,
        p: 0,
        boostUntil: 0,
        pauseUntil: 0,
        nextEvent: 0.7 + Math.random() * 0.6 + i * 0.25,
        seg: 0,
        word: '',
        wordUntil: 0,
        doneAt: null,
      })),
    };
  }

  const say = (text) => setComments((c) => [{ id: Math.random(), text }, ...c].slice(0, 3));

  // Intro → countdown → GO!
  useEffect(() => {
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    at(2000, () => {
      setPhase('count');
      setCount(3);
      sfx.beep();
    });
    at(2750, () => {
      setCount(2);
      sfx.beep();
    });
    at(3500, () => {
      setCount(1);
      sfx.beep();
    });
    at(4250, () => {
      setCount(0);
      sfx.go();
      sfx.whoosh();
    });
    at(4800, () => {
      setPhase('race');
      say(vs ? `And they're off! ${heroes[0].name} vs ${heroes[1].name}!` : `${heroes[0].name} grabbed your food and took off!`);
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The race simulation loop.
  useEffect(() => {
    if (phase !== 'race') return undefined;
    const s = sim.current;
    let raf;
    let last = performance.now();
    let doneTimer;

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      s.t += dt;

      s.runners.forEach((r, i) => {
        if (r.doneAt !== null) return;
        const h = r.hero;

        if (s.t >= r.nextEvent && r.p < 0.92) {
          r.nextEvent = s.t + 0.9 + Math.random() * 0.7;
          const roll = Math.random();
          if (roll < 0.34) {
            r.boostUntil = s.t + 1;
            r.word = pick(h.boostWords);
            r.wordUntil = s.t + 0.9;
            sfx.boost();
            if (s.t - s.lastComment > 1) {
              say(`${r.word} ${h.name} hits a speed boost!`);
              s.lastComment = s.t;
            }
          } else if (roll < 0.44 && r.p > 0.15) {
            r.pauseUntil = s.t + 0.7;
            r.word = '😅';
            r.wordUntil = s.t + 0.7;
            say(`Oops! ${h.name} ${pick(FUNNY_PAUSES)}`);
            s.lastComment = s.t;
          }
        }

        if (s.t >= r.pauseUntil) {
          const base = 0.085 + h.stats.speed * 0.0045;
          const wobble = 0.85 + 0.3 * Math.sin(s.t * 1.3 + i * 2.1);
          const boost = s.t < r.boostUntil ? 1.9 : 1;
          r.p = Math.min(1, r.p + dt * base * wobble * boost);
        }

        // movement sound effects: a thwip at each new web swing, a stomp at each landing
        const segs = h.style === 'web' ? 7 : h.style === 'leap' ? 6 : 0;
        if (segs) {
          const seg = Math.floor(r.p * segs);
          if (seg !== r.seg) {
            r.seg = seg;
            if (h.style === 'web') sfx.swing();
            else sfx.stomp();
          }
        }

        if (r.p >= 1) {
          r.doneAt = s.t;
          if (!s.winner) {
            s.winner = r;
            sfx.win();
            say(vs ? `🏆 ${h.name} reaches ${name || 'your'} house first!` : `🏠 ${h.name} is at your door!`);
            doneTimer = setTimeout(() => {
              setPhase('done');
              sfx.stamp();
              sfx.cheer();
            }, 1400);
          }
        }
      });

      if (vs && !s.winner) {
        const [a, b] = s.runners;
        const leader = a.p >= b.p ? a : b;
        if (leader !== s.leader && Math.abs(a.p - b.p) > 0.03 && s.t - s.lastComment > 1.2) {
          s.leader = leader;
          s.lastComment = s.t;
          say(`${leader.hero.name} takes the lead!`);
        }
        if (a.p > 0.8 && Math.abs(a.p - b.p) < 0.04 && !s.milestones.has('close')) {
          s.milestones.add('close');
          say("It's neck and neck! Who will win?!");
        }
      } else if (!vs) {
        const r = s.runners[0];
        const steps = [
          [0.3, 'Zooming over downtown...'],
          [0.6, 'Halfway there! The food is still super hot.'],
          [0.85, 'Almost at your house!'],
        ];
        steps.forEach(([at, text]) => {
          if (r.p > at && !s.milestones.has(at)) {
            s.milestones.add(at);
            say(text);
          }
        });
      }

      setFrame((f) => f + 1);
      if (s.runners.some((r) => r.doneAt === null) || !s.winner) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(doneTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const s = sim.current;
  const lines = Object.entries(cart).filter(([, q]) => q > 0);
  const places = [...new Set(lines.map(([id]) => itemById(id).r))].map((r) => restaurantById(r).name);
  const winner = s.winner;
  const loser = vs && winner ? s.runners.find((r) => r !== winner) : null;

  return (
    <section className="delivery">
      <div className="route-head">
        <span className="pin">🏪 {places[0]}{places.length > 1 ? ` + ${places.length - 1} more` : ''}</span>
        <span className="route-dots" aria-hidden="true" />
        <span className="pin">🏠 {name ? `${name}'s house` : 'Your house'}</span>
      </div>

      <div className={`track${phase === 'count' && count === 0 ? ' shake' : ''}`}>
        {s.runners.map((r, i) => {
          const racing = (phase === 'race' || phase === 'done') && r.doneAt === null;
          const pose = poseFor(r.hero.style, r.p, s.t, racing);
          const word = s.t < r.wordUntil ? r.word : '';
          return (
            <div key={r.hero.id} className={`lane lane-${r.hero.style}${racing ? ' racing' : ''}`} style={{ '--c': r.hero.color }}>
              <Skyline seed={i * 7 + 2} />
              <div className="finish" aria-hidden="true" />
              <span className={`house${r.doneAt !== null ? ' arrived' : ''}`} aria-hidden="true">
                🏠
              </span>
              <div className="lane-label">
                {vs && <b>P{i + 1}</b>} {r.hero.name}
                {winner === r && <span className="crown-mini"> 👑</span>}
              </div>
              <div className={`runner${s.t < r.boostUntil && racing ? ' boosting' : ''}`} style={{ left: `calc(${r.p} * (100% - 96px) + 6px)` }}>
                {pose.web !== undefined && <span className="webline" style={{ transform: `rotate(${pose.web}deg)` }} />}
                {pose.trail && <span className="trail" style={{ bottom: `${30 - pose.y}px` }} />}
                {pose.dust && <span className="dust">💨</span>}
                <div className="sprite" style={{ transform: `translateY(${pose.y}px) rotate(${pose.rot}deg)` }}>
                  <HeroArt id={r.hero.id} size={64} carrying flames={!!pose.flames} />
                </div>
                {word && (
                  <span className="boost-word" style={{ bottom: `${110 - pose.y}px` }}>
                    {word}
                  </span>
                )}
              </div>
              <div className="progress" aria-hidden="true">
                <span style={{ width: `${r.p * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="commentary panel" aria-live="polite">
        <span className="mic">🎙️ Live</span>
        <ul>
          {comments.length === 0 && <li>Heroes are getting ready...</li>}
          {comments.map((c) => (
            <li key={c.id}>{c.text}</li>
          ))}
        </ul>
      </div>

      <div className="order-chips">
        {lines.map(([id, q]) => {
          const it = itemById(id);
          return (
            <span key={id} className="order-chip">
              <FoodPic item={it} className="chip-pic" /> {it.name} <b>×{q}</b>
            </span>
          );
        })}
      </div>

      {phase === 'intro' &&
        (vs ? (
          <div className="intro vs-intro" aria-live="polite">
            {heroes.map((h, i) => (
              <div key={h.id} className={`intro-half ${i ? 'right' : 'left'}`}>
                <HeroArt id={h.id} size={130} carrying />
                <span>{h.name}</span>
              </div>
            ))}
            <div className="intro-vs">VS</div>
          </div>
        ) : (
          <div className="intro solo-intro" style={{ '--c': heroes[0].color }} aria-live="polite">
            <HeroArt id={heroes[0].id} size={150} carrying />
            <p>{heroes[0].name} is on the way!</p>
          </div>
        ))}

      {phase === 'count' && (
        <div className={`countdown${count === 0 ? ' go' : ''}`} key={count} aria-live="assertive">
          {count === 0 ? 'GO!' : count}
        </div>
      )}

      {phase === 'done' && winner && (
        <div className="modal-back">
          <Confetti />
          <div className="result panel" role="dialog" aria-label="Delivered">
            <div className="result-stamp">Delivered!</div>
            <div className="result-art" style={{ '--c': winner.hero.color }}>
              <span className="crown">👑</span>
              <HeroArt id={winner.hero.id} size={130} carrying shadow />
            </div>
            <h2 className="result-title">{vs ? `${winner.hero.name} wins!` : `${winner.hero.name} did it!`}</h2>
            <p className="bubble">“{winner.hero.quote}”</p>
            <p className="result-meta">
              {name ? `Hey ${name}, your` : 'Your'} food arrived in <b>{winner.doneAt.toFixed(1)} hero-seconds</b>.
              {loser && ` ${loser.hero.name} came 2nd. Still super!`}
            </p>
            <div className="food-pile" aria-hidden="true">
              {lines.slice(0, 6).map(([id]) => (
                <FoodPic key={id} item={itemById(id)} className="pile-pic" lazy={false} />
              ))}
            </div>
            <div className="sheet-actions">
              {vs && (
                <button type="button" className="btn" onClick={onRematch}>
                  ⚔️ Rematch!
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={onOrderMore}>
                Order more food
              </button>
            </div>
            <button type="button" className="link-btn" onClick={onHome}>
              Back to start
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

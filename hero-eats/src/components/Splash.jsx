import { useRef, useState } from 'react';
import HeroArt from './HeroArt.jsx';
import FoodPic from './FoodPic.jsx';
import { HEROES, itemById } from '../data.js';
import { sfx } from '../sound.js';

const FLOATERS = ['chk-biryani', 'margherita', 'mega-burger', 'bucket', 'fries', 'shake'];

function Letters({ text, start = 0 }) {
  return [...text].map((ch, i) => (
    <span key={i} className="ch" style={{ '--n': start + i }}>
      {ch}
    </span>
  ));
}

export default function Splash({ name, setName, onStart }) {
  const [talk, setTalk] = useState(null); // { id, n }
  const timer = useRef();

  const poke = (h) => {
    sfx.hero(h.id);
    setTalk((t) => ({ id: h.id, n: (t?.n || 0) + 1 }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTalk(null), 1800);
  };

  return (
    <section className="splash">
      <div className="rays" aria-hidden="true" />
      {FLOATERS.map((id, i) => (
        <span key={id} className={`floater f${i}`} aria-hidden="true">
          <FoodPic item={itemById(id)} lazy={false} />
        </span>
      ))}

      <p className="kicker">Superhero food delivery</p>
      <h1 className="logo" aria-label="Hero Eats!">
        <span aria-hidden="true">
          <Letters text="Hero" />
        </span>
        <span aria-hidden="true">
          <Letters text="Eats!" start={4} />
        </span>
      </h1>
      <p className="tagline">Biryani, burgers, pizza, mandi, fried chicken and fries, delivered by superheroes who race to your door.</p>

      <div className="hero-row">
        {HEROES.map((h, i) => {
          const talking = talk?.id === h.id;
          return (
            <button
              key={h.id}
              type="button"
              data-sfx="custom"
              className="hero-stand"
              style={{ '--d': `${i * 0.18}s`, '--c': h.color }}
              onClick={() => poke(h)}
              aria-label={`${h.name} says hi`}
            >
              {talking && (
                <span className="say" key={talk.n}>
                  {h.hello}
                </span>
              )}
              <div className="bob">
                <div className={talking ? 'hero-jump' : ''} key={talking ? talk.n : 'idle'}>
                  <HeroArt id={h.id} size={92} carrying shadow />
                </div>
              </div>
              <span className="hero-tag">{h.name}</span>
            </button>
          );
        })}
      </div>
      <p className="tap-hint">Tap a hero to say hi!</p>

      <form
        className="start-form"
        onSubmit={(e) => {
          e.preventDefault();
          onStart();
        }}
      >
        <label htmlFor="kid-name" className="name-label">
          What's your name, hero fan?
        </label>
        <div className="start-row">
          <input
            id="kid-name"
            className="name-input"
            value={name}
            maxLength={16}
            placeholder="Type your name"
            onChange={(e) => {
              if (e.target.value.length > name.length) sfx.key();
              setName(e.target.value);
            }}
            autoComplete="off"
          />
          <button type="submit" className="btn btn-big btn-ready">
            Let's Order!
          </button>
        </div>
      </form>
    </section>
  );
}

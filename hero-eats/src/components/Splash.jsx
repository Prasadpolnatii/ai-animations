import HeroArt from './HeroArt.jsx';
import { HEROES } from '../data.js';

export default function Splash({ name, setName, onStart }) {
  return (
    <section className="splash">
      <div className="rays" aria-hidden="true" />
      <p className="kicker">Superhero food delivery</p>
      <h1 className="logo">
        <span>Hero</span>
        <span>Eats!</span>
      </h1>
      <p className="tagline">Biryani, burgers, mandi, fried chicken and fries, delivered by superheroes who race to your door.</p>

      <div className="hero-row">
        {HEROES.map((h, i) => (
          <div key={h.id} className="hero-stand" style={{ '--d': `${i * 0.18}s`, '--c': h.color }}>
            <div className="bob">
              <HeroArt id={h.id} size={92} carrying shadow />
            </div>
            <span className="hero-tag">{h.name}</span>
          </div>
        ))}
      </div>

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
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn btn-big">
            Let's Order!
          </button>
        </div>
      </form>
    </section>
  );
}

import { useRef, useState } from 'react';
import { MENU, RESTAURANTS, restaurantById, itemById } from '../data.js';
import { sfx } from '../sound.js';
import FoodPic from './FoodPic.jsx';
import { flyTo } from '../fx.js';
import credits from '../assets/food/credits.json';

const BURST_WORDS = ['POW!', 'YUM!', 'ZAP!', 'BAM!', 'WHAM!', 'KA-CHOW!'];

function Stepper({ qty, onAdd, onRemove, label }) {
  return (
    <div className="stepper" role="group" aria-label={`${label} quantity`}>
      <button type="button" data-sfx="custom" onClick={onRemove} aria-label={`Remove one ${label}`}>
        −
      </button>
      <span key={qty} className="qty-pop">
        {qty}
      </span>
      <button type="button" data-sfx="custom" onClick={onAdd} aria-label={`Add one more ${label}`}>
        +
      </button>
    </div>
  );
}

export default function Menu({ name, cart, setQty, onNext }) {
  const [filter, setFilter] = useState('all');
  const [bursts, setBursts] = useState([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const bagRef = useRef(null);

  const items = filter === 'all' ? MENU : MENU.filter((m) => m.r === filter);
  const lines = Object.entries(cart).filter(([, q]) => q > 0);
  const count = lines.reduce((n, [, q]) => n + q, 0);
  const total = lines.reduce((n, [id, q]) => n + itemById(id).price * q, 0);

  const add = (item, e) => {
    sfx.pop();
    setQty(item.id, (cart[item.id] || 0) + 1);
    const land = () => {
      setBump((b) => b + 1);
      sfx.coin();
    };
    const card = e?.currentTarget?.closest?.('.food-card');
    if (card) flyTo(card.querySelector('.food-pic'), bagRef.current, land);
    else land();
    if (e?.clientX) {
      const b = { id: Math.random(), x: e.clientX, y: e.clientY, word: BURST_WORDS[(Math.random() * BURST_WORDS.length) | 0] };
      setBursts((all) => [...all, b]);
      setTimeout(() => setBursts((all) => all.filter((x) => x.id !== b.id)), 800);
    }
  };
  const remove = (item) => {
    sfx.remove();
    setQty(item.id, Math.max(0, (cart[item.id] || 0) - 1));
  };

  return (
    <section className="menu">
      <h2 className="screen-title">
        What are you hungry for{name ? `, ${name}` : ''}?
      </h2>

      <div className="chips" role="tablist" aria-label="Restaurants">
        <button type="button" role="tab" aria-selected={filter === 'all'} className="chip" onClick={() => setFilter('all')}>
          ⭐ Everything
        </button>
        {RESTAURANTS.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={filter === r.id}
            className="chip"
            style={{ '--rc': r.color }}
            onClick={() => setFilter(r.id)}
          >
            {r.emoji} {r.name}
          </button>
        ))}
      </div>

      <div className="food-grid" key={filter}>
        {items.map((item, i) => {
          const r = restaurantById(item.r);
          const qty = cart[item.id] || 0;
          return (
            <article key={item.id} className={`food-card${qty ? ' in-cart' : ''}`} style={{ '--rc': r.color, '--i': i }}>
              {item.tag && <span className="badge">{item.tag}</span>}
              <div className="photo">
                <FoodPic item={item} />
                <span className="sticker" aria-hidden="true">
                  {item.side}
                </span>
              </div>
              <h3>{item.name}</h3>
              <p className="from">{r.name}</p>
              <p className="spice">{item.spice ? '🌶️'.repeat(item.spice) : 'Not spicy'}</p>
              <div className="food-row">
                <span className="price">₹{item.price}</span>
                {qty ? (
                  <Stepper qty={qty} label={item.name} onAdd={(e) => add(item, e)} onRemove={() => remove(item)} />
                ) : (
                  <button type="button" className="btn btn-add" data-sfx="custom" onClick={(e) => add(item, e)}>
                    Add +
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {credits.length > 0 && (
        <button type="button" className="link-btn credits-link" onClick={() => setCreditsOpen(true)}>
          📷 Photo credits
        </button>
      )}

      {bursts.map((b) => (
        <span key={b.id} className="burst" style={{ left: b.x, top: b.y }} aria-hidden="true">
          {b.word}
        </span>
      ))}

      <div className="cart-bar">
        <div className="cart-bar-inner">
          <button
            type="button"
            className="cart-summary"
            key={bump}
            onClick={() => count && setSheetOpen(true)}
            disabled={!count}
          >
            <span className="bag" ref={bagRef}>
              🛍️{count > 0 && <b>{count}</b>}
            </span>
            {count ? (
              <span>
                <strong>₹{total}</strong> <small>See my order</small>
              </span>
            ) : (
              <span>Add some yummy food!</span>
            )}
          </button>
          <button type="button" className={`btn${count ? ' btn-ready' : ''}`} disabled={!count} onClick={onNext}>
            Pick a Hero ➜
          </button>
        </div>
      </div>

      {sheetOpen && (
        <div className="modal-back" onClick={() => setSheetOpen(false)}>
          <div className="sheet panel" role="dialog" aria-label="Your order" onClick={(e) => e.stopPropagation()}>
            <h3 className="sheet-title">Your Hero Order</h3>
            <ul className="order-list">
              {lines.map(([id, q]) => {
                const it = itemById(id);
                return (
                  <li key={id}>
                    <FoodPic item={it} className="ol-pic" />
                    <span className="ol-name">
                      {it.name}
                      <small>₹{it.price * q}</small>
                    </span>
                    <Stepper qty={q} label={it.name} onAdd={() => add(it)} onRemove={() => remove(it)} />
                  </li>
                );
              })}
            </ul>
            <div className="order-total">
              <span>Hero delivery fee</span>
              <span>₹0 (heroes work for free!)</span>
            </div>
            <div className="order-total big">
              <span>Total</span>
              <span>₹{total}</span>
            </div>
            <div className="sheet-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setSheetOpen(false)}>
                Add more
              </button>
              <button
                type="button"
                className="btn"
                disabled={!count}
                onClick={() => {
                  setSheetOpen(false);
                  onNext();
                }}
              >
                Pick a Hero ➜
              </button>
            </div>
          </div>
        </div>
      )}
      {creditsOpen && (
        <div className="modal-back" onClick={() => setCreditsOpen(false)}>
          <div className="sheet panel credits" role="dialog" aria-label="Photo credits" onClick={(e) => e.stopPropagation()}>
            <h3 className="sheet-title">Photo credits</h3>
            <p className="credits-note">Food photos come from Wikimedia Commons and are used under their open licenses. Thank you, photographers!</p>
            <ul>
              {credits.map((c) => (
                <li key={c.id}>
                  <b>{itemById(c.id)?.name}</b>: “{c.title}” by {c.artist || 'unknown'}, {c.license}.{' '}
                  <a href={c.page} target="_blank" rel="noreferrer">
                    Source
                  </a>
                </li>
              ))}
            </ul>
            <div className="sheet-actions">
              <button type="button" className="btn" onClick={() => setCreditsOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// All the app content lives here. Rename heroes, restaurants or dishes freely.

export const HEROES = [
  {
    id: 'web',
    hello: 'Thwip! Hungry, buddy?',
    name: 'Web Dash',
    style: 'web',
    color: '#e8233a',
    power: 'Web-swings between skyscrapers',
    move: 'Swing',
    stats: { speed: 8, strength: 6, cool: 10 },
    quote: "Swung over 12 rooftops and didn't spill a single grain of rice!",
    boostWords: ['THWIP!', 'SWING!'],
  },
  {
    id: 'comet',
    hello: 'Faster than a shooting star!',
    name: 'Captain Comet',
    style: 'fly',
    color: '#2453d6',
    power: 'Flies faster than a shooting star',
    move: 'Fly',
    stats: { speed: 10, strength: 9, cool: 8 },
    quote: 'Faster than a shooting star, and your food is still piping hot!',
    boostWords: ['WHOOSH!', 'ZOOM!'],
  },
  {
    id: 'iron',
    hello: 'Rocket boots: ready!',
    name: 'Iron Blaze',
    style: 'rocket',
    color: '#d61f2c',
    power: 'Rocket boots and food-warming armor',
    move: 'Rocket',
    stats: { speed: 9, strength: 8, cool: 10 },
    quote: 'My armor heaters kept your meal at a perfect 65°C. Science!',
    boostWords: ['BOOM!', 'JETS ON!'],
  },
  {
    id: 'smash',
    hello: 'SMASH... snack time!',
    name: 'Mega Smash',
    style: 'leap',
    color: '#43b047',
    power: 'Leaps a whole city block in one jump',
    move: 'Leap',
    stats: { speed: 7, strength: 10, cool: 9 },
    quote: 'SMASH! ...I mean, enjoy your meal. Gently!',
    boostWords: ['SMASH!', 'STOMP!'],
  },
];

export const FUNNY_PAUSES = [
  'stopped to sign an autograph!',
  'waved at a fan on a rooftop!',
  'helped a kitten down from a tree!',
  'paused to take a hero selfie!',
  'got stuck at a red light (heroes follow the rules)!',
];

export const RESTAURANTS = [
  { id: 'biryani', name: 'Royal Biryani House', emoji: '🍛', color: '#ff9f1c' },
  { id: 'mandi', name: 'Mandi Mountain', emoji: '🍖', color: '#e76f51' },
  { id: 'wok', name: 'Dragon Wok', emoji: '🐉', color: '#ef476f' },
  { id: 'burger', name: 'Burger Blast', emoji: '🍔', color: '#ffbe0b' },
  { id: 'chicken', name: 'Crispy Cluck', emoji: '🍗', color: '#f15bb5' },
  { id: 'fries', name: 'Fry Factory', emoji: '🍟', color: '#00bbf9' },
  { id: 'pizza', name: 'Slice Squad Pizza', emoji: '🍕', color: '#9b5de5' },
];

export const MENU = [
  { id: 'chk-biryani', r: 'biryani', name: 'Chicken Dum Biryani', emoji: '🍛', side: '🍗', price: 249, spice: 2, tag: 'Bestseller' },
  { id: 'mut-biryani', r: 'biryani', name: 'Mutton Biryani', emoji: '🍛', side: '🍖', price: 329, spice: 3 },
  { id: 'egg-biryani', r: 'biryani', name: 'Egg Biryani', emoji: '🍛', side: '🥚', price: 189, spice: 1 },
  { id: 'veg-biryani', r: 'biryani', name: 'Veg Biryani', emoji: '🍛', side: '🥕', price: 169, spice: 1 },

  { id: 'chk-mandi', r: 'mandi', name: 'Chicken Mandi', emoji: '🍚', side: '🍗', price: 299, spice: 1, tag: 'Hero pick' },
  { id: 'mut-mandi', r: 'mandi', name: 'Mutton Mandi', emoji: '🍚', side: '🍖', price: 399, spice: 1 },
  { id: 'faham-mandi', r: 'mandi', name: 'Al Faham Mandi', emoji: '🍚', side: '🔥', price: 349, spice: 2 },

  { id: 'chk-fr', r: 'wok', name: 'Chicken Fried Rice', emoji: '🍚', side: '🍗', price: 179, spice: 1, tag: 'Bestseller' },
  { id: 'egg-fr', r: 'wok', name: 'Egg Fried Rice', emoji: '🍚', side: '🍳', price: 149, spice: 0 },
  { id: 'sch-fr', r: 'wok', name: 'Schezwan Fried Rice', emoji: '🍚', side: '🌶️', price: 189, spice: 3 },
  { id: 'noodles', r: 'wok', name: 'Hakka Noodles', emoji: '🍜', side: '🥢', price: 159, spice: 1 },
  { id: 'manchurian', r: 'wok', name: 'Chicken Manchurian', emoji: '🥟', side: '🌶️', price: 199, spice: 2 },

  { id: 'mega-burger', r: 'burger', name: 'Mega Hero Burger', emoji: '🍔', side: '🧀', price: 199, spice: 0, tag: 'Bestseller' },
  { id: 'chk-burger', r: 'burger', name: 'Crispy Chicken Burger', emoji: '🍔', side: '🍗', price: 169, spice: 1 },
  { id: 'kids-meal', r: 'burger', name: 'Happy Hero Kids Meal', emoji: '🎁', side: '🧸', price: 229, spice: 0, tag: 'Free toy!' },
  { id: 'cone', r: 'burger', name: 'Soft Serve Cone', emoji: '🍦', side: '✨', price: 49, spice: 0 },

  { id: 'bucket', r: 'chicken', name: 'Fried Chicken Bucket', emoji: '🍗', side: '⭐', price: 449, spice: 1, tag: 'Share it!' },
  { id: 'popcorn', r: 'chicken', name: 'Popcorn Chicken', emoji: '🍿', side: '🍗', price: 149, spice: 1 },
  { id: 'wings', r: 'chicken', name: 'Hot & Crispy Wings', emoji: '🍗', side: '🔥', price: 199, spice: 3 },
  { id: 'strips', r: 'chicken', name: 'Chicken Strips', emoji: '🍗', side: '🥫', price: 179, spice: 0 },

  { id: 'fries', r: 'fries', name: 'Classic French Fries', emoji: '🍟', side: '🧂', price: 99, spice: 0, tag: 'Bestseller' },
  { id: 'peri-fries', r: 'fries', name: 'Peri Peri Fries', emoji: '🍟', side: '🌶️', price: 119, spice: 2 },
  { id: 'cheese-fries', r: 'fries', name: 'Cheesy Loaded Fries', emoji: '🍟', side: '🧀', price: 149, spice: 0 },
  { id: 'shake', r: 'fries', name: 'Chocolate Thick Shake', emoji: '🥤', side: '🍫', price: 129, spice: 0 },

  { id: 'margherita', r: 'pizza', name: 'Cheesy Margherita Pizza', emoji: '🍕', side: '🧀', price: 199, spice: 0, tag: 'Bestseller' },
  { id: 'pepperoni', r: 'pizza', name: 'Pepperoni Power Pizza', emoji: '🍕', side: '⚡', price: 299, spice: 1 },
  { id: 'veggie-pizza', r: 'pizza', name: 'Farm Fresh Veggie Pizza', emoji: '🍕', side: '🌽', price: 249, spice: 0 },
  { id: 'chk-pizza', r: 'pizza', name: 'Chicken Tikka Pizza', emoji: '🍕', side: '🍗', price: 329, spice: 2, tag: 'Hero pick' },
  { id: 'garlic-bread', r: 'pizza', name: 'Garlic Breadsticks', emoji: '🥖', side: '🧄', price: 129, spice: 0 },
  { id: 'lava-cake', r: 'pizza', name: 'Choco Lava Cake', emoji: '🍫', side: '🌋', price: 99, spice: 0 },
];

// Real food photos (from Wikimedia Commons, openly licensed). See src/assets/food/credits.json.
const PHOTOS = import.meta.glob('./assets/food/*.webp', { eager: true, import: 'default' });
export const photoFor = (id) => PHOTOS[`./assets/food/${id}.webp`];

export const heroById = (id) => HEROES.find((h) => h.id === id);
export const restaurantById = (id) => RESTAURANTS.find((r) => r.id === id);
export const itemById = (id) => MENU.find((m) => m.id === id);

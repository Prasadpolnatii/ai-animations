import { photoFor } from '../data.js';

/** A dish's real photo, falling back to its emoji when no photo exists. */
export default function FoodPic({ item, className = '', lazy = true }) {
  const src = photoFor(item.id);
  if (!src) {
    return (
      <span className={`food-pic food-pic-emoji ${className}`} aria-hidden="true">
        {item.emoji}
      </span>
    );
  }
  return <img className={`food-pic ${className}`} src={src} alt={item.name} loading={lazy ? 'lazy' : 'eager'} decoding="async" />;
}

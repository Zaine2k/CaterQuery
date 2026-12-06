import { useState } from 'react';

// Dish photo, or a lettered placeholder when there is none or the image link is broken.
export default function DishPhoto({ dish }) {
  const [broken, setBroken] = useState(null);
  const url = dish.photoUrl;
  return url && broken !== url ? (
    <img className="photo" src={url} alt="" loading="lazy" onError={() => setBroken(url)} />
  ) : (
    <div className="photo placeholder" aria-hidden>{dish.name[0]}</div>
  );
}

import { photoAt } from '../../lib/format';

// Green band at the top of a main page, matching the homepage hero. The right side holds
// plates of food (dishes) or, without dishes, one plate with an icon or avatar on it (plate).
export default function Banner({ title, text, plate, dishes = [], children }) {
  const food = dishes.filter((d) => d.photoUrl).slice(0, 3);
  return (
    <header className="banner">
      <div className="banner-text">
        <h1>{title}</h1>
        {text && <p>{text}</p>}
        {children && <div className="actions">{children}</div>}
      </div>
      <div className="banner-plates" aria-hidden="true">
        {food.length
          ? food.map((d) => <img key={d.id} src={photoAt(d, 330).photoUrl} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />)
          : plate && <span className="banner-plate">{plate}</span>}
      </div>
    </header>
  );
}

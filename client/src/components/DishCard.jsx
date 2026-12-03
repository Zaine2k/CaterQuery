import TagBadges from './TagBadges';

export function DishPhoto({ dish }) {
  return dish.photoUrl ? (
    <img className="photo" src={dish.photoUrl} alt="" />
  ) : (
    <div className="photo placeholder" aria-hidden>{dish.name[0]}</div>
  );
}

export default function DishCard({ dish, tags, onClick, selected, action }) {
  return (
    <div className={`dish-card ${selected ? 'selected' : ''}`}>
      <button type="button" className="dish-main" onClick={onClick}>
        <DishPhoto dish={dish} />
        <div className="dish-body">
          <strong>{dish.name}</strong>
          {dish.description && <p className="muted clamp">{dish.description}</p>}
          <TagBadges tagIds={dish.tagIds} tags={tags} />
        </div>
      </button>
      {action}
    </div>
  );
}

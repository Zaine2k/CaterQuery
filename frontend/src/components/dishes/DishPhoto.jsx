// Dish photo, or a lettered placeholder when there is none.
export default function DishPhoto({ dish }) {
  return dish.photoUrl ? (
    <img className="photo" src={dish.photoUrl} alt="" />
  ) : (
    <div className="photo placeholder" aria-hidden>{dish.name[0]}</div>
  );
}

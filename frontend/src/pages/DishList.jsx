import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, Trash2, UtensilsCrossed } from 'lucide-react';
import { api } from '../api';
import { useFeedback } from '../lib/feedback';
import { Banner, Button, ButtonLink, DishBrowser, ErrorText, Loading, PillTabs } from '../components';
import { courseKey } from '../components/dishes/courses';
import { courseTabs } from '../components/dishes/courseTabs';

export default function DishList() {
  const navigate = useNavigate();
  const { toast, ask } = useFeedback();
  const [data, setData] = useState(null);
  const [course, setCourse] = useState(null);
  const [failed, setFailed] = useState(null); // { id, message } of the dish that could not be deleted

  useEffect(() => {
    Promise.all([api.dishes(), api.tags()]).then(([dishes, tags]) => setData({ dishes, tags }));
  }, []);

  async function remove(dish) {
    if (!(await ask({ title: `Delete ${dish.name}?`, text: 'This cannot be undone.', action: 'Delete' }))) return;
    setFailed(null);
    try {
      await api.deleteDish(dish.id);
      toast('Dish deleted');
      setData((d) => ({ ...d, dishes: d.dishes.filter((x) => x.id !== dish.id) }));
    } catch (err) {
      setFailed({ id: dish.id, message: err.message });
    }
  }

  // Edit and Delete on each card. A refused delete says why on the card itself.
  const actions = (dish) => (
    <>
      <ButtonLink to={`/dishes/${dish.id}/edit`} aria-label={`Edit ${dish.name}`}><Pencil size={14} aria-hidden="true" />Edit</ButtonLink>
      <Button variant="danger" onClick={() => remove(dish)} aria-label={`Delete ${dish.name}`}><Trash2 size={14} aria-hidden="true" />Delete</Button>
      {failed?.id === dish.id && <ErrorText>{failed.message}</ErrorText>}
    </>
  );

  if (!data) return <Loading banner />;

  const shown = data.dishes.filter((d) => !course || courseKey(d) === course);

  return (
    <>
      <Banner title="Dishes" text={`${data.dishes.length} on your menu.`} dishes={shown} plate={<UtensilsCrossed size={44} />}>
        <ButtonLink variant="primary" to="/dishes/new"><Plus size={18} aria-hidden="true" />New dish</ButtonLink>
      </Banner>
      <PillTabs label="Course" options={courseTabs(data.dishes)} value={course} onChange={setCourse} />
      <DishBrowser showPrice dishes={shown} tags={data.tags} actions={actions} onSelect={(d) => navigate(`/dishes/${d.id}/edit`)} />
    </>
  );
}

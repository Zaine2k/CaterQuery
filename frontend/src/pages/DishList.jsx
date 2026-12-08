import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, UtensilsCrossed } from 'lucide-react';
import { api } from '../api';
import { Banner, ButtonLink, DishBrowser, Loading, PillTabs } from '../components';
import { courseKey } from '../components/dishes/courses';
import { courseTabs } from '../components/dishes/courseTabs';

export default function DishList() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [course, setCourse] = useState(null);

  useEffect(() => {
    Promise.all([api.dishes(), api.tags()]).then(([dishes, tags]) => setData({ dishes, tags }));
  }, []);

  if (!data) return <Loading />;

  const shown = data.dishes.filter((d) => !course || courseKey(d) === course);

  return (
    <>
      <Banner title="Dishes" text={`${data.dishes.length} on your menu. Tap one to edit it.`} dishes={shown} plate={<UtensilsCrossed size={44} />}>
        <ButtonLink variant="primary" to="/dishes/new"><Plus size={18} aria-hidden="true" />New dish</ButtonLink>
      </Banner>
      <PillTabs label="Course" options={courseTabs(data.dishes)} value={course} onChange={setCourse} />
      <DishBrowser showPrice dishes={shown} tags={data.tags} onSelect={(d) => navigate(`/dishes/${d.id}/edit`)} />
    </>
  );
}

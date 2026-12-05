import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '../api';
import { ButtonLink, DishBrowser, Loading, PageHeader } from '../components';

export default function DishList() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([api.dishes(), api.tags()]).then(([dishes, tags]) => setData({ dishes, tags }));
  }, []);

  if (!data) return <Loading />;

  return (
    <>
      <PageHeader title="Dishes">
        <ButtonLink variant="primary" to="/dishes/new"><Plus size={16} aria-hidden="true" />New dish</ButtonLink>
      </PageHeader>
      <DishBrowser showPrice dishes={data.dishes} tags={data.tags} onSelect={(d) => navigate(`/dishes/${d.id}/edit`)} />
    </>
  );
}

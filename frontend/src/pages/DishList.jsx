import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { filterDishes } from '../lib/format';
import DishCard from '../components/DishCard';
import Loading from '../components/Loading';
import TagFilter from '../components/TagFilter';

export default function DishList() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState({ diet: [], free: [], search: '' });

  useEffect(() => {
    Promise.all([api.dishes(), api.tags()]).then(([dishes, tags]) => setData({ dishes, tags }));
  }, []);

  if (!data) return <Loading />;
  const shown = filterDishes(data.dishes, filter).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <div className="page-head">
        <h1>Dishes</h1>
        <Link className="btn primary" to="/dishes/new">New dish</Link>
      </div>
      <input type="search" placeholder="Search dishes" value={filter.search} onChange={(e) => setFilter({ ...filter, search: e.target.value })} />
      <TagFilter tags={data.tags} value={filter} onChange={(v) => setFilter({ ...filter, ...v })} />
      <div className="grid">
        {shown.map((d) => (
          <DishCard key={d.id} dish={d} tags={data.tags} onClick={() => navigate(`/dishes/${d.id}/edit`)} />
        ))}
      </div>
      {!shown.length && <p className="muted">No dishes found.</p>}
    </>
  );
}

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { formatDate } from '../lib/format';
import Loading from '../components/Loading';
import MenuView from '../components/MenuView';

// Public page opened from an event's QR code. No sign-in required.
export default function MenuPage() {
  const { token } = useParams();
  const [data, setData] = useState(undefined);

  useEffect(() => {
    api.menu(token).then(setData);
  }, [token]);

  return (
    <main className="menu-page">
      {data === undefined ? (
        <Loading />
      ) : data === null ? (
        <p>This menu link is not valid.</p>
      ) : (
        <>
          <header className="menu-head">
            <h1>{data.event.name}</h1>
            <p className="muted">{formatDate(data.event.date)} · {data.event.venue}</p>
          </header>
          <MenuView dishes={data.dishes} tags={data.tags} ingredients={data.ingredients} />
        </>
      )}
    </main>
  );
}

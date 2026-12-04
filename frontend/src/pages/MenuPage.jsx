import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPublicMenu } from '../api/publicMenu';
import { formatDate } from '../lib/format';
import { Loading, MenuView } from '../components';

// Public page opened from an event's QR code. No sign-in required. View only.
export default function MenuPage() {
  const { token } = useParams();
  const [data, setData] = useState(undefined); // undefined: loading, null: invalid link
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setData(undefined);
    setFailed(false);
    getPublicMenu(token)
      .then((menu) => current && setData(menu))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [token]);

  return (
    <main className="menu-page">
      {failed ? (
        <p>Couldn't load the menu. Please try again.</p>
      ) : data === undefined ? (
        <Loading />
      ) : data === null ? (
        <p>This menu link is not valid.</p>
      ) : (
        <>
          <header className="menu-head">
            <h1>{data.event.name}</h1>
            <p className="muted">{formatDate(data.event.date)}{data.event.venue && ` · ${data.event.venue}`}</p>
          </header>
          <MenuView dishes={data.dishes} tags={data.tags} ingredients={data.ingredients} />
        </>
      )}
    </main>
  );
}

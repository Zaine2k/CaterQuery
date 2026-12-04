import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPublicMenu } from '../api/publicMenu';
import { formatDate } from '../lib/format';
import { Loading, MenuView } from '../components';
import '../styles/pages-extras.css';
import './MenuPage.css';

// Public page opened from an event's QR code. No sign-in required. View only, and never shows prices.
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
    <div className="qr-menu">
      <main className="menu-page">
        {failed ? (
          <p>Menu unavailable. Try again.</p>
        ) : data === undefined ? (
          <Loading />
        ) : data === null ? (
          <p>This menu link isn't valid.</p>
        ) : (
          <>
            <header className="menu-head">
              <h1>{data.event.name}</h1>
              <hr className="menu-rule" />
              <p className="muted">{formatDate(data.event.date)}{data.event.venue && ` · ${data.event.venue}`}</p>
            </header>
            <MenuView dishes={data.dishes} tags={data.tags} ingredients={data.ingredients} />
          </>
        )}
      </main>
    </div>
  );
}

import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar no-print">
        <Link to="/events" className="brand">CaterQuery</Link>
        <nav>
          <NavLink to="/events">Events</NavLink>
          {user.role === 'admin' && <NavLink to="/dishes">Dishes</NavLink>}
        </nav>
        <div className="user">
          <span className="muted">{user.name} · {user.role}</span>
          <button className="btn small" onClick={logout}>Sign out</button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}

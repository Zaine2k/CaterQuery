import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { Button } from '../ui/Button';
import LogoMark from '../ui/Logo';

// Signed-in shell: top bar with role-based nav, then the current page.
export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar no-print">
        <Link to="/events" className="brand brand-logo">
          <LogoMark width={40} label="" />
          <span className="brand-word">Cater<span>Query</span></span>
        </Link>
        <nav>
          <NavLink to="/events">Events</NavLink>
          {user.role === 'admin' && <NavLink to="/dishes">Dishes</NavLink>}
          {user.role === 'admin' && <NavLink to="/clients">Clients</NavLink>}
          {user.role === 'client' && <NavLink to="/payments">Payments</NavLink>}
        </nav>
        <div className="user">
          <span className="muted">{user.name} · {user.role}</span>
          <Button size="small" onClick={logout}>Sign out</Button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}

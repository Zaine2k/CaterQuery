import { Link, NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, CreditCard, UserRound, UtensilsCrossed, Users } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { Button } from '../ui/Button';
import LogoMark from '../ui/Logo';
import '../../styles/pages-extras.css';

const icon = (Icon) => <Icon size={16} aria-hidden="true" focusable="false" />;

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
          <NavLink to="/events">{icon(CalendarDays)}Events</NavLink>
          {user.role === 'admin' && <NavLink to="/dishes">{icon(UtensilsCrossed)}Dishes</NavLink>}
          {user.role === 'admin' && <NavLink to="/people">{icon(Users)}People</NavLink>}
          {user.role === 'client' && <NavLink to="/payments">{icon(CreditCard)}Payments</NavLink>}
          <NavLink to="/account" className="nav-account">{icon(UserRound)}<span className="account-label">Account</span></NavLink>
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

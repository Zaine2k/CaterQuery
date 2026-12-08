import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { CreditCard, LayoutDashboard, UserRound, UtensilsCrossed, Users } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import LogoMark from '../ui/Logo';
import ProfileMenu from './ProfileMenu';
import '../../styles/pages-extras.css';

const icon = (Icon) => <Icon size={18} aria-hidden="true" focusable="false" />;

// Signed-in shell: top bar with role-based nav and the profile menu, then the current page.
export default function Layout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  return (
    <>
      <header className="topbar app-bar no-print">
        <Link to="/" className="brand brand-logo" aria-label="CaterQuery homepage">
          <LogoMark width={40} label="" />
          <span className="brand-word">Cater<span>Query</span></span>
        </Link>
        {/* On phones this becomes a tab bar along the bottom of the screen (.app-bar nav) */}
        <nav aria-label="Main">
          <NavLink to="/events">{icon(LayoutDashboard)}Dashboard</NavLink>
          {user.role === 'admin' && <NavLink to="/dishes">{icon(UtensilsCrossed)}Dishes</NavLink>}
          {user.role === 'admin' && <NavLink to="/people">{icon(Users)}People</NavLink>}
          {user.role === 'client' && <NavLink to="/payments">{icon(CreditCard)}Payments</NavLink>}
          <NavLink to="/account">{icon(UserRound)}Account</NavLink>
        </nav>
        <ProfileMenu />
      </header>
      {/* The key makes each page fade in (.page-in) */}
      <main key={pathname} className="page-in">
        <Outlet />
      </main>
    </>
  );
}

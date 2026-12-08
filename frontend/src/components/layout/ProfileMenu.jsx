import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, House, LayoutDashboard, LogOut, UserRound } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import Avatar from '../ui/Avatar';

const LINKS = [['/', 'Homepage', House], ['/events', 'Dashboard', LayoutDashboard], ['/account', 'My account', UserRound]];

// The signed-in user's picture and name, top right. Opens links to their pages and Sign out.
export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => { if (!root.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      trigger.current.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="profile" ref={root}>
      <button
        ref={trigger} type="button" className="profile-button" aria-label={`Profile: ${user.name}`}
        aria-expanded={open} aria-controls="profile-panel" onClick={() => setOpen(!open)}
      >
        <Avatar name={user.name} size={36} />
        <span className="profile-name">{user.name}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div id="profile-panel" className="profile-panel">
          <p><strong>{user.name}</strong><span className="muted">{user.role[0].toUpperCase() + user.role.slice(1)} account</span></p>
          {LINKS.filter(([to]) => to !== pathname).map(([to, label, Icon]) => (
            <Link key={to} to={to} onClick={() => setOpen(false)}><Icon size={18} aria-hidden="true" />{label}</Link>
          ))}
          <button type="button" onClick={() => { setOpen(false); logout(); }}><LogOut size={18} aria-hidden="true" />Sign out</button>
        </div>
      )}
    </div>
  );
}

import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api } from '../api';
import { SIGNED_OUT } from '../api/http.js';

const AuthContext = createContext(null);

// The session itself is an HttpOnly cookie that scripts cannot read. This is only a copy
// of who is signed in, kept so the right pages show straight away after a refresh.
const KEY = 'caterquery-user';

function cachedUser() {
  try {
    const cached = JSON.parse(localStorage.getItem(KEY) || 'null');
    return cached && cached.roleId != null ? cached : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(cachedUser);
  const [leaving, setLeaving] = useState(false); // the user tapped Sign out

  function remember(u) {
    if (u) localStorage.setItem(KEY, JSON.stringify(u));
    else localStorage.removeItem(KEY);
    if (u) setLeaving(false);
    setUser(u);
  }

  useEffect(() => {
    // The API answers 401 when the session is missing or has expired: go back to the login page.
    const signedOut = () => remember(null);
    window.addEventListener(SIGNED_OUT, signedOut);

    // On load, check the cached user against the server. This catches an expired
    // session, and a cached login left over from before sessions existed.
    if (cachedUser()) api.me().then(remember).catch(() => {});

    return () => window.removeEventListener(SIGNED_OUT, signedOut);
  }, []);

  const login = async (email, password) => remember(await api.login(email, password));
  const register = async (account) => remember(await api.register(account));
  // Re-reads the signed-in user (after they change their own name or email).
  const refresh = async () => remember(await api.me());

  async function logout() {
    setLeaving(true);
    remember(null);
    await api.logout().catch(() => {});
  }

  return <AuthContext.Provider value={{ user, leaving, login, register, logout, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Signing out goes to the homepage. Anyone else who is not signed in goes to the login page,
// then back to the page they wanted.
export function RequireAuth({ roles, children }) {
  const { user, leaving } = useAuth();
  const location = useLocation();
  if (!user && leaving) return <Navigate to="/" replace />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/events" replace />;
  return children;
}

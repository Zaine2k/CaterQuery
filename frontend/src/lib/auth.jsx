import { createContext, useContext, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api } from '../api';

const AuthContext = createContext(null);
const KEY = 'caterquery-user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const cached = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (cached && cached.roleId == null) { // stale login from before role ids existed
      localStorage.removeItem(KEY);
      return null;
    }
    return cached;
  });

  async function login(email, password) {
    const u = await api.login(email, password);
    localStorage.setItem(KEY, JSON.stringify(u));
    setUser(u);
  }

  function logout() {
    localStorage.removeItem(KEY);
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export function RequireAuth({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/events" replace />;
  return children;
}

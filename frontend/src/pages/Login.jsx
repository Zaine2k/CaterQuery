import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

const DEMO = [
  ['Admin', 'admin@caterquery.test'],
  ['Staff', 'sam@caterquery.test'],
  ['Client', 'client@caterquery.test'],
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (user) return <Navigate to="/events" replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate(location.state?.from || '/events', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="center">
      <form className="card stack narrow" onSubmit={submit}>
        <h1>CaterQuery</h1>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary">Sign in</button>
        <div className="chip-row">
          <span className="label">Demo</span>
          {DEMO.map(([label, demoEmail]) => (
            <button key={label} type="button" className="chip" onClick={() => { setEmail(demoEmail); setPassword('password'); }}>
              {label}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}

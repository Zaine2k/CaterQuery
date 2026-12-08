import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Button, Chip, ErrorText, Field, LogoMark } from '../components';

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
        <div className="auth-logo">
          <LogoMark width={112} label="" />
          <h1 className="brand">Cater<span>Query</span></h1>
        </div>
        <Field label="Email">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </Field>
        <Field label="Password">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" variant="primary">Sign in</Button>
        <p className="muted">New client? <Link to="/register">Create an account</Link></p>
        <p className="muted"><Link to="/">Back to the homepage</Link></p>
        <div className="chip-row">
          <span className="label">Demo</span>
          {DEMO.map(([label, demoEmail]) => (
            <Chip key={label} onClick={() => { setEmail(demoEmail); setPassword('password'); }}>{label}</Chip>
          ))}
        </div>
      </form>
    </div>
  );
}

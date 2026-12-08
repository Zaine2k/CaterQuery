import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Button, ErrorText, Field, LogoMark } from '../components';

// Sign up for a client account. Staff and admin accounts are created by the business.
export default function Register() {
  const { user, register } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Signed up: on to the page they were after, or the homepage.
  if (user) return <Navigate to={location.state?.from || '/'} replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('The two passwords do not match.');

    setBusy(true);
    try {
      const { confirm, ...account } = form;
      await register(account);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="center">
      <form className="card stack narrow" onSubmit={submit}>
        <div className="auth-logo">
          <LogoMark width={72} />
          <h1>Create your account</h1>
        </div>
        <p className="muted">For clients booking an event with us.</p>
        <Field label="First name">
          <input value={form.firstName} onChange={set('firstName')} required maxLength={50} autoComplete="given-name" />
        </Field>
        <Field label="Last name">
          <input value={form.lastName} onChange={set('lastName')} required maxLength={50} autoComplete="family-name" />
        </Field>
        <Field label="Email">
          <input type="email" value={form.email} onChange={set('email')} required maxLength={255} autoComplete="username" />
        </Field>
        <Field label="Phone (optional)">
          <input type="tel" value={form.phone} onChange={set('phone')} maxLength={20} autoComplete="tel" />
        </Field>
        <Field label="Password (8 characters or more)">
          <input type="password" value={form.password} onChange={set('password')} required minLength={8} maxLength={72} autoComplete="new-password" />
        </Field>
        <Field label="Confirm password">
          <input type="password" value={form.confirm} onChange={set('confirm')} required autoComplete="new-password" />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
        <p className="muted">Already have an account? <Link to="/login" state={location.state}>Sign in</Link></p>
      </form>
    </div>
  );
}

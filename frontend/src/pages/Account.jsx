import { useEffect, useState } from 'react';
import { KeyRound, LogOut, UserRound } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { Avatar, Banner, Button, Card, ErrorText, Field, Loading } from '../components';

const ROLE = { admin: 'Administrator', staff: 'Staff', client: 'Client' };

// "My account": every role can see and change their own details and password.
export default function Account() {
  const { refresh, logout } = useAuth();
  const [form, setForm] = useState(null);
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [pwSaved, setPwSaved] = useState('');

  useEffect(() => {
    api.account()
      .then((a) => { setRole(a.role); setForm({ firstName: a.firstName, lastName: a.lastName, email: a.email, phone: a.phone }); })
      .catch((err) => setError(err.message));
  }, []);

  if (!form) return error ? <ErrorText>{error}</ErrorText> : <Loading banner />;

  const set = (key) => (e) => { setForm({ ...form, [key]: e.target.value }); setSaved(''); };
  const setP = (key) => (e) => { setPw({ ...pw, [key]: e.target.value }); setPwSaved(''); };

  async function saveDetails(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.updateAccount(form);
      await refresh();
      setSaved('Saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPwError('');
    if (pw.next !== pw.confirm) return setPwError('The two new passwords do not match.');
    try {
      await api.changePassword(pw.current, pw.next);
      setPw({ current: '', next: '', confirm: '' });
      setPwSaved('Password changed.');
    } catch (err) {
      setPwError(err.message);
    }
  }

  const name = `${form.firstName} ${form.lastName}`.trim();
  return (
    <>
      <Banner title={name || 'My account'} text={`${ROLE[role] ?? role} account`} plate={<Avatar name={name || '?'} size={88} />} />

      <div className="account-grid">
      <form onSubmit={saveDetails}>
        <Card as="section" className="form-grid">
          <h2 className="span-2 icon-title"><UserRound size={22} aria-hidden="true" />Your details</h2>
          <Field label="First name">
            <input value={form.firstName} onChange={set('firstName')} required maxLength={50} autoComplete="given-name" />
          </Field>
          <Field label="Last name">
            <input value={form.lastName} onChange={set('lastName')} required maxLength={50} autoComplete="family-name" />
          </Field>
          <Field label="Email">
            <input type="email" value={form.email} onChange={set('email')} required maxLength={255} autoComplete="email" />
          </Field>
          <Field label="Phone (optional)">
            <input type="tel" value={form.phone} onChange={set('phone')} maxLength={20} autoComplete="tel" />
          </Field>
          <div className="span-2 actions">
            <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Saving…' : 'Save details'}</Button>
            {saved && <span className="muted" role="status">{saved}</span>}
          </div>
          <div className="span-2"><ErrorText>{error}</ErrorText></div>
        </Card>
      </form>

      <form onSubmit={savePassword}>
        <Card as="section" className="form-grid">
          <h2 className="span-2 icon-title"><KeyRound size={22} aria-hidden="true" />Change password</h2>
          <Field label="Current password" wide>
            <input type="password" value={pw.current} onChange={setP('current')} required autoComplete="current-password" />
          </Field>
          <Field label="New password (8 characters or more)">
            <input type="password" value={pw.next} onChange={setP('next')} required minLength={8} maxLength={72} autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password">
            <input type="password" value={pw.confirm} onChange={setP('confirm')} required autoComplete="new-password" />
          </Field>
          <div className="span-2 actions">
            <Button type="submit">Change password</Button>
            {pwSaved && <span className="muted" role="status">{pwSaved}</span>}
          </div>
          <div className="span-2"><ErrorText>{pwError}</ErrorText></div>
        </Card>
      </form>
      </div>
      <Button className="sign-out" onClick={logout}><LogOut size={18} aria-hidden="true" />Sign out</Button>
    </>
  );
}

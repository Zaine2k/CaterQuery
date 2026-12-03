import { useEffect, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';

function Home() {
  const [status, setStatus] = useState('checking...');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('unreachable'));
  }, []);

  return (
    <main>
      <h1>CaterQuery</h1>
      <p>API status: {status}</p>
      <nav>
        <Link to="/admin">Admin</Link> · <Link to="/staff">Staff</Link> ·{' '}
        <Link to="/menu/demo">Client menu</Link>
      </nav>
    </main>
  );
}

const Placeholder = ({ title }) => (
  <main>
    <h1>{title}</h1>
    <p>Coming soon.</p>
    <Link to="/">Back</Link>
  </main>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/admin" element={<Placeholder title="Admin dashboard" />} />
      <Route path="/staff" element={<Placeholder title="Staff events" />} />
      {/* Target of each event's QR code */}
      <Route path="/menu/:eventId" element={<Placeholder title="Event menu" />} />
    </Routes>
  );
}

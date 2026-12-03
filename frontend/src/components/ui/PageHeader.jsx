import { Link } from 'react-router-dom';

// Page title with an optional back link above it and actions on the right.
// back: { to, label }
export default function PageHeader({ title, back, children }) {
  return (
    <>
      {back && <Link to={back.to} className="back no-print">← {back.label ?? 'Back'}</Link>}
      <div className="page-head">
        <h1>{title}</h1>
        {children && <div className="actions no-print">{children}</div>}
      </div>
    </>
  );
}

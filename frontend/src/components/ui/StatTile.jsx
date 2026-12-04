export default function StatTile({ icon: Icon, label, value, hint, tone = 'default' }) {
  return (
    <div className={`stat-tile tone-${tone}`}>
      {Icon && <span className="stat-icon"><Icon size={18} strokeWidth={2} aria-hidden="true" /></span>}
      <span className="stat-body">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
        {hint && <span className="stat-hint">{hint}</span>}
      </span>
    </div>
  );
}

export function StatGrid({ children }) {
  return <div className="stat-grid">{children}</div>;
}

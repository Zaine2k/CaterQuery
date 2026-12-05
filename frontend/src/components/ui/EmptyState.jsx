export default function EmptyState({ icon: Icon, title, action, children }) {
  if (!Icon && !title && !action) return <p className="muted">{children}</p>;
  return (
    <div className="empty-state">
      {Icon && <span className="empty-icon"><Icon size={24} strokeWidth={2} aria-hidden="true" /></span>}
      {title && <strong className="empty-title">{title}</strong>}
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  );
}

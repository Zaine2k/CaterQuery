export default function IconText({ icon: Icon, children }) {
  return (
    <span className="icon-text">
      {Icon && <Icon size={16} strokeWidth={2} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}

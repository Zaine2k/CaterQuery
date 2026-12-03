// White bordered panel. Use `as="section"` for form sections.
export default function Card({ as: Tag = 'div', title, className = '', children }) {
  return (
    <Tag className={`card ${className}`}>
      {title && <h2>{title}</h2>}
      {children}
    </Tag>
  );
}

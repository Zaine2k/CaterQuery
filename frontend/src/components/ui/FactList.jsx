// Label/value pairs. items: [[label, value, { warn }?]]; falsy items are skipped.
export default function FactList({ items, className = '' }) {
  return (
    <dl className={`facts ${className}`}>
      {items.filter(Boolean).map(([label, value, opts]) => (
        <div key={label} className="fact">
          <dt>{label}</dt>
          <dd className={opts?.warn ? 'warn' : undefined}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

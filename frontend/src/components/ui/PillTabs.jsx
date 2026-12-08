// Pick one of a few views. options: [{ id, label, icon? }]. Scrolls sideways when it does not fit.
export default function PillTabs({ label, options, value, onChange }) {
  return (
    <div className="pill-tabs" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.id)} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.icon && <span className="pill-icon" aria-hidden="true">{o.icon}</span>}
          {o.label}
        </button>
      ))}
    </div>
  );
}

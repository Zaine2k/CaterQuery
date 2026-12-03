// Toggle pill. kind="allergen" uses the warning colour when on.
export default function Chip({ on = false, onClick, kind, children }) {
  return (
    <button type="button" className={`chip ${kind ?? ''} ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on}>
      {children}
    </button>
  );
}

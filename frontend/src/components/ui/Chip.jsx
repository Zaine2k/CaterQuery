export default function Chip({ on, onClick, kind, children }) {
  return (
    <button type="button" className={`chip ${kind ?? ''} ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on}>
      {children}
    </button>
  );
}

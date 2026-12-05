const LABELS = ['', 'Mild', 'Medium', 'Hot'];

function Chilli({ on }) {
  return (
    <svg className={`chilli${on ? ' on' : ''}`} width="16" height="16" viewBox="0 0 24 24" fill="currentColor"
      aria-hidden="true">
      <path d="M4 9c2.500-2.500 7-2 10 1.200 2.500 2.700 3.500 5.800 6.500 8.800C12 21.500 3 18 4 9z" />
      <path d="M13 6.500c.5-1.500 1.500-2.800 3-3.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// 0 renders nothing; 1-3 shows that many red chillies (always 3 slots would be noisy, so only the lit ones).
export default function SpiceMeter({ level = 0, showLabel = false }) {
  const n = Math.max(0, Math.min(3, Math.round(Number(level) || 0)));
  if (!n) return null;
  const label = `${LABELS[n]} spicy`;
  return (
    <span className="spice" role="img" aria-label={label}>
      <span className="spice-icons" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => <Chilli key={i} on />)}
      </span>
      {showLabel && <span className="spice-label" aria-hidden="true">{label}</span>}
    </span>
  );
}

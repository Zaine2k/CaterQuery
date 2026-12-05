export default function ProgressBar({ value = 0, max = 100, label }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max}
      aria-valuenow={Math.max(0, Math.min(value, max))}>
      <div className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

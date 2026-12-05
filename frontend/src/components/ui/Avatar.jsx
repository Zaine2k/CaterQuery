const COLORS = ['#4f6f5c', '#5b6b8c', '#8a5a6e', '#7a6a3a', '#4a7480', '#7d5a45'];

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

const initials = (name) =>
  String(name || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

export default function Avatar({ name, size = 32 }) {
  const bg = COLORS[hash(String(name || '')) % COLORS.length];
  return (
    <span className="avatar" title={name} role="img" aria-label={name}
      style={{ width: size, height: size, background: bg, fontSize: Math.max(12, Math.round(size * 0.4)) }}>
      {initials(name)}
    </span>
  );
}

export function AvatarGroup({ names = [], max = 4, size = 32 }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <span className="avatar-group">
      {shown.map((n, i) => <Avatar key={`${n}-${i}`} name={n} size={size} />)}
      {extra > 0 && (
        <span className="avatar avatar-more" title={names.slice(max).join(', ')}
          style={{ width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.4)) }}>
          +{extra}
        </span>
      )}
    </span>
  );
}

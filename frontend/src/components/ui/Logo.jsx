// The CaterQuery mark: a CQ monogram. The C tucks under the Q, and the Q's tail is a fork
// crossing into the plate. Colours come from the theme (C = text, Q and fork = accent).
//
// `bg` must be the colour the mark sits on: it draws the thin gaps that let the C pass under
// the Q and the fork pass over the ring. Small marks use heavier strokes so they stay legible.
const WEIGHTS = {
  regular: { line: 7, gap: 15, tine: 3, cross: 3.5, handle: 6, tineGap: 7, crossGap: 7.5, handleGap: 10 },
  bold: { line: 9, gap: 17, tine: 4.5, cross: 5, handle: 8, tineGap: 8.5, crossGap: 9, handleGap: 12 },
};

function Fork({ stroke, w, gap }) {
  const t = gap ? w.tineGap : w.tine;
  return (
    <g stroke={stroke}>
      <line x1="2.5" y1="-6" x2="13" y2="-6" strokeWidth={t} />
      <line x1="2" y1="0" x2="13" y2="0" strokeWidth={t} />
      <line x1="2.5" y1="6" x2="13" y2="6" strokeWidth={t} />
      <line x1="14" y1="-6" x2="14" y2="6" strokeWidth={gap ? w.crossGap : w.cross} />
      <line x1="15" y1="0" x2="38" y2="0" strokeWidth={gap ? w.handleGap : w.handle} />
    </g>
  );
}

export default function LogoMark({ width = 40, bg = 'var(--surface)', label = 'CaterQuery' }) {
  const w = width >= 80 ? WEIGHTS.regular : WEIGHTS.bold;
  return (
    <svg
      className="logo-mark"
      viewBox="-1.8 10.45 120 86"
      width={width}
      height={Math.round((width * 86) / 120)}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : 'true'}
      focusable="false"
    >
      <path d="M57.3 30.2 A28 28 0 1 0 57.3 69.8" fill="none" stroke="var(--text)" strokeWidth={w.line} strokeLinecap="round" />
      <circle cx="72" cy="50" r="28" fill="none" stroke={bg} strokeWidth={w.gap} />
      <circle cx="72" cy="50" r="28" fill="none" stroke="var(--accent)" strokeWidth={w.line} />
      <g transform="translate(80.5 58.5) rotate(45)" strokeLinecap="round" fill="none">
        <Fork stroke={bg} w={w} gap />
        <Fork stroke="var(--accent)" w={w} />
      </g>
    </svg>
  );
}

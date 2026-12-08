import { Check, TriangleAlert } from 'lucide-react';
import Chip from '../ui/Chip';
import { needLabel } from '../../lib/dietary';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Pick the guests' dietary needs, then how many guests have each one.
// value: [{ tagId, guestCount }]. max: the event's guest count, if entered yet.
export function DietaryNeedsInput({ tags, value, onChange, max }) {
  const has = (tag) => value.some((n) => n.tagId === tag.id);
  const toggle = (tag) =>
    onChange(has(tag) ? value.filter((n) => n.tagId !== tag.id) : [...value, { tagId: tag.id, guestCount: '' }]);
  const setCount = (tagId, guestCount) => onChange(value.map((n) => (n.tagId === tagId ? { ...n, guestCount } : n)));
  const ordered = [...tags].sort((a, b) => b.kind.localeCompare(a.kind));

  return (
    <div className="stack">
      <div className="need-chips">
        {ordered.map((t) => (
          <Chip key={t.id} kind={t.kind === 'allergen' ? 'allergen' : undefined} on={has(t)} onClick={() => toggle(t)}>
            {needLabel(t)}
          </Chip>
        ))}
      </div>
      {value.length > 0 && (
        <div className="need-counts">
          {ordered.filter(has).map((t) => (
            <label key={t.id}>
              {needLabel(t)}: how many guests?
              <input
                type="number" inputMode="numeric" min="1" max={max || undefined} step="1" required
                value={value.find((n) => n.tagId === t.id).guestCount}
                onChange={(e) => setCount(t.id, e.target.value)}
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// The needs as a list. With showCoverage, each also says how much of the menu suits those
// guests, and warns when there is no main they can eat.
export function DietaryNeedsList({ needs, showCoverage = false }) {
  return (
    <>
      <ul className="need-list">
        {needs.map((n) => (
          <li key={n.tagId} className={showCoverage && !n.mains ? 'missing' : undefined}>
            <strong>{n.guestCount ? `${plural(Number(n.guestCount), 'guest')}: ` : ''}{needLabel(n)}</strong>
            {showCoverage && (
              <span>
                {n.mains ? <Check size={16} aria-hidden="true" /> : <TriangleAlert size={16} aria-hidden="true" />}
                {n.mains ? plural(n.mains, 'main') : 'No main they can eat'}
                {n.dishes > n.mains && `, ${n.dishes - n.mains} other ${n.dishes - n.mains === 1 ? 'dish' : 'dishes'}`}
              </span>
            )}
          </li>
        ))}
      </ul>
      {showCoverage && needs.length > 1 && (
        <p className="muted">Each need is checked on its own. Check the menu yourself for a guest with more than one.</p>
      )}
    </>
  );
}

import Chip from './Chip';
import { toggle } from '../lib/format';

// value: { diet: number[], free: number[] }
export default function TagFilter({ tags, value, onChange }) {
  const diet = tags.filter((t) => t.kind === 'diet');
  const allergens = tags.filter((t) => t.kind === 'allergen');
  const active = value.diet.length + value.free.length > 0;

  return (
    <div className="filter">
      <div className="chip-row">
        <span className="label">Diet</span>
        {diet.map((t) => (
          <Chip key={t.id} on={value.diet.includes(t.id)} onClick={() => onChange({ ...value, diet: toggle(value.diet, t.id) })}>
            {t.name}
          </Chip>
        ))}
      </div>
      <div className="chip-row">
        <span className="label">Free from</span>
        {allergens.map((t) => (
          <Chip key={t.id} kind="allergen" on={value.free.includes(t.id)} onClick={() => onChange({ ...value, free: toggle(value.free, t.id) })}>
            {t.name}
          </Chip>
        ))}
        {active && (
          <button type="button" className="link" onClick={() => onChange({ diet: [], free: [] })}>Clear</button>
        )}
      </div>
    </div>
  );
}

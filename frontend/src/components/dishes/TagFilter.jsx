import ChipGroup from '../ui/ChipGroup';
import { TextButton } from '../ui/Button';

// "Diet" (must have all) and "Free from" (must have none) filters.
// Each group has its label on its own line above its row of chips.
// value: { diet: number[], free: number[] }; onChange receives the same shape.
export default function TagFilter({ tags, value, onChange }) {
  const active = value.diet.length + value.free.length > 0;
  return (
    <div className="filter">
      <div className="filter-group">
        <span className="filter-label">Diet</span>
        <ChipGroup
          options={tags.filter((t) => t.kind === 'diet')}
          value={value.diet}
          onChange={(diet) => onChange({ ...value, diet })}
        />
      </div>
      <div className="filter-group">
        <span className="filter-label">Free from</span>
        <ChipGroup
          kind="allergen"
          options={tags.filter((t) => t.kind === 'allergen')}
          value={value.free}
          onChange={(free) => onChange({ ...value, free })}
        >
          {active && <TextButton onClick={() => onChange({ ...value, diet: [], free: [] })}>Clear</TextButton>}
        </ChipGroup>
      </div>
    </div>
  );
}

import Chip from './Chip';
import { toggle } from '../../lib/format';

// Multi-select as a row of chips.
// options: [{ id, name }], value: array of selected ids, onChange(newIds).
// Extra children (e.g. a Clear button) render at the end of the row.
export default function ChipGroup({ label, options, value, onChange, kind, children }) {
  return (
    <div className="chip-row">
      {label && <span className="label">{label}</span>}
      {options.map((o) => (
        <Chip key={o.id} kind={kind} on={value.includes(o.id)} onClick={() => onChange(toggle(value, o.id))}>
          {o.name}
        </Chip>
      ))}
      {children}
    </div>
  );
}

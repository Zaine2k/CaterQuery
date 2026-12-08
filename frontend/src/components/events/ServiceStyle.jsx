import { Flame, Truck, UtensilsCrossed } from 'lucide-react';
import PillTabs from '../ui/PillTabs';

// How the food gets to the guests. Keys match event.service_style in the database.
export const SERVICE_STYLES = {
  DROP_OFF: { label: 'Drop-off', Icon: Truck, hint: 'Food is delivered ready to eat. No staff stay to serve.' },
  BUFFET: { label: 'Buffet', Icon: UtensilsCrossed, hint: 'Food arrives cooked. Staff set up and serve.' },
  ON_SITE: { label: 'Cooked on site', Icon: Flame, hint: 'Staff cook or finish the food at the venue.' },
};

// value: a key above, or null when it is not decided.
export function ServiceStyleInput({ value, onChange }) {
  return (
    <div className="stack service-style">
      <PillTabs
        label="Service style" value={value ?? null} onChange={onChange}
        options={[
          ...Object.entries(SERVICE_STYLES).map(([id, { label, Icon }]) => ({ id, label, icon: <Icon size={18} /> })),
          { id: null, label: 'Not sure yet' },
        ]}
      />
      <p className="muted">{SERVICE_STYLES[value]?.hint ?? 'This can be decided later.'}</p>
    </div>
  );
}

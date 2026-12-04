import { DietIcon, AllergenIcon } from '../ui/TagIcons';

// Read-only diet (green) and allergen (amber) labels for a dish, each with its icon.
export default function TagBadges({ tagIds, tags }) {
  return (
    <div className="badges">
      {tags.filter((t) => tagIds.includes(t.id)).map((t) => (
        <span key={t.id} className={`badge ${t.kind}`}>
          {t.kind === 'allergen' ? <AllergenIcon name={t.name} size={12} /> : <DietIcon name={t.name} size={12} />}
          {t.kind === 'allergen' ? `Contains ${t.name.toLowerCase()}` : t.name}
        </span>
      ))}
    </div>
  );
}

// Read-only diet (green) and allergen (amber) labels for a dish.
export default function TagBadges({ tagIds, tags }) {
  return (
    <div className="badges">
      {tags.filter((t) => tagIds.includes(t.id)).map((t) => (
        <span key={t.id} className={`badge ${t.kind}`}>
          {t.kind === 'allergen' ? `Contains ${t.name.toLowerCase()}` : t.name}
        </span>
      ))}
    </div>
  );
}

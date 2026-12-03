export default function TagBadges({ tagIds, tags }) {
  const list = tags.filter((t) => tagIds.includes(t.id));
  return (
    <div className="badges">
      {list.map((t) => (
        <span key={t.id} className={`badge ${t.kind}`}>{t.kind === 'allergen' ? `Contains ${t.name.toLowerCase()}` : t.name}</span>
      ))}
    </div>
  );
}

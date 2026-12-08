// Grey shapes where the content will be. banner: the page starts with a <Banner>.
export default function Loading({ banner = false, rows = 4 }) {
  return (
    <div className="skeletons" role="status">
      <span className="sr-only">Loading…</span>
      {banner && <div className="skeleton skeleton-banner" />}
      {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton" />)}
    </div>
  );
}

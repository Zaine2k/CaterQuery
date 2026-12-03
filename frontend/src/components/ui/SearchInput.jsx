export default function SearchInput({ value, onChange, placeholder = 'Search' }) {
  return <input type="search" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />;
}

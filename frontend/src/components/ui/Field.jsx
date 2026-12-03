// Label wrapped around a form control. `wide` spans the full row of a .form-grid.
export default function Field({ label, wide, children }) {
  return (
    <label className={wide ? 'span-2' : undefined}>
      {label}
      {children}
    </label>
  );
}

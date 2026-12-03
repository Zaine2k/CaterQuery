// Save/cancel row that sticks to the bottom of long forms.
export default function FormActions({ children }) {
  return <div className="actions sticky-actions">{children}</div>;
}

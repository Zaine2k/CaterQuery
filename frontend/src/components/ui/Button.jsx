import { Link } from 'react-router-dom';

const classes = (variant, size, className = '') =>
  ['btn', variant, size === 'small' && 'small', className].filter(Boolean).join(' ');

// variant: 'primary' | 'danger' | undefined. size: 'small' | undefined.
export function Button({ variant, size, className, type = 'button', ...props }) {
  return <button type={type} className={classes(variant, size, className)} {...props} />;
}

// A link styled as a button.
export function ButtonLink({ variant, size, className, ...props }) {
  return <Link className={classes(variant, size, className)} {...props} />;
}

// Plain text-style button, e.g. "Clear" or "Show past events".
export function TextButton({ className = '', ...props }) {
  return <button type="button" className={`link ${className}`} {...props} />;
}

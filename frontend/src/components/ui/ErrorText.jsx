export default function ErrorText({ children }) {
  return children ? <p className="error" role="alert">{children}</p> : null;
}

// Minimal JSON client for the Express API. Vite proxies /api to the server during development.
// A GET that answers 404 resolves to null; any other error throws with the API's message.
// A 401 means the session is missing or expired: the app is told so it can show the login page.
export const SIGNED_OUT = 'caterquery:signed-out';

export async function http(method, path, body) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 404 && method === 'GET') return null;
  if (res.status === 401) window.dispatchEvent(new Event(SIGNED_OUT));
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error || res.statusText);
  return json;
}

const KEY = 'dukkan.session';

export function loadSession() {
  try {
    const session = JSON.parse(localStorage.getItem(KEY));
    if (!session) return null;
    const payload = JSON.parse(atob(session.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
}

// The four services word their errors differently. Turn all of them into one string.
export function errorText(data, status) {
  const text = data?.message ?? data?.error?.message ?? data?.error;
  if (typeof text === 'string') return text;
  if (status >= 500) return 'The shop is not answering right now. Try again in a minute.';
  return 'That did not work. Check what you entered and try again.';
}

export async function api(path, { method = 'GET', body } = {}) {
  const session = loadSession();
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body && !isForm && { 'Content-Type': 'application/json' }),
        ...(session && { Authorization: `Bearer ${session.token}` }),
      },
      body: isForm ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new Error('No connection to the shop. Check your internet and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && session) window.dispatchEvent(new Event('session-expired'));
    throw Object.assign(new Error(errorText(data, res.status)), { status: res.status });
  }
  return data;
}

// Lists return "_id", a saved product returns "id"
export const idOf = (item) => item._id ?? item.id;

export const money = (value = 0) => {
  const digits = Number.isInteger(value) ? 0 : 2; // 850 or 1,250.50, never 1,250.5
  return `${value.toLocaleString('en', { minimumFractionDigits: digits, maximumFractionDigits: digits })} EGP`;
};
export const day = (value) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

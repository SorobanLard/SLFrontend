const key = 'sorobanlard.pendingGift';

// Keep one pending claim per tab. Only the random reference travels to login.
export function saveGiftReturn(token: string): string | null {
  try {
    const id = crypto.randomUUID();
    const expires = Date.now() + 10 * 60_000;
    sessionStorage.setItem(key, JSON.stringify({ id, token, expires }));
    return id;
  } catch {
    return null;
  }
}

export function takeGiftReturn(id: string): string | null {
  try {
    const pending = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    if (pending?.id !== id) return null;
    sessionStorage.removeItem(key);
    const { token, expires } = pending;
    if (typeof expires !== 'number' || expires <= Date.now()) return null;
    if (typeof token !== 'string' || !token || token === '.' || token === '..') return null;
    return `/gift/claim/${encodeURIComponent(token)}`;
  } catch {
    return null;
  }
}

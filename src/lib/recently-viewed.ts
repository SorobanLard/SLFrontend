export const RECENTLY_VIEWED_KEY = 'sorobanlard_recently_viewed';
const configuredLimit = Number(process.env.NEXT_PUBLIC_RECENTLY_VIEWED_LIMIT);
export const RECENTLY_VIEWED_LIMIT =
  Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 8;
export const RECENTLY_VIEWED_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export interface RecentlyViewedEntry {
  courseId: string;
  viewedAt: string;
}

function readEntries(): RecentlyViewedEntry[] | null {
  if (typeof window === 'undefined') return [];
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
  } catch {
    // Do not overwrite history when a storage read fails.
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is RecentlyViewedEntry =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as RecentlyViewedEntry).courseId === 'string' &&
        typeof (entry as RecentlyViewedEntry).viewedAt === 'string',
    );
  } catch {
    return [];
  }
}

function writeEntries(entries: RecentlyViewedEntry[]): void {
  try {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(entries));
  } catch {
    // Browsing history is best-effort when storage is unavailable.
  }
}

function recentEntries(entries: RecentlyViewedEntry[], now: number): RecentlyViewedEntry[] {
  const latest = new Map<string, number>();
  for (const entry of entries) {
    const id = entry.courseId.trim();
    const time = Date.parse(entry.viewedAt);
    if (!id || !Number.isFinite(time) || time > now || now - time > RECENTLY_VIEWED_MAX_AGE_MS) continue;
    if (time > (latest.get(id) ?? -Infinity)) latest.set(id, time);
  }
  return Array.from(latest)
    .sort((a, b) => b[1] - a[1])
    .slice(0, RECENTLY_VIEWED_LIMIT)
    .map(([courseId, time]) => ({ courseId, viewedAt: new Date(time).toISOString() }));
}

export function getRecentlyViewed(now = Date.now()): RecentlyViewedEntry[] {
  const entries = readEntries();
  if (!entries) return [];
  const recent = recentEntries(entries, now);
  if (JSON.stringify(entries) !== JSON.stringify(recent)) writeEntries(recent);
  return recent;
}

export function recordRecentlyViewed(courseId: string, now = Date.now()): void {
  if (typeof window === 'undefined' || !courseId?.trim() || !Number.isFinite(new Date(now).getTime())) return;
  const entries = readEntries();
  if (!entries) return;
  writeEntries(recentEntries([
    { courseId, viewedAt: new Date(now).toISOString() },
    ...entries,
  ], now));
}

export function clearRecentlyViewed(): void {
  try {
    window.localStorage.removeItem(RECENTLY_VIEWED_KEY);
  } catch {
    // Storage can be unavailable in private browsing.
  }
}

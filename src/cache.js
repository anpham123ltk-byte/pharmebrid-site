const CACHE_PREFIX = "pb_cache_";
const CACHE_TTL = 5 * 60 * 1000;

function cacheKey(name) {
  return `${CACHE_PREFIX}${name}`;
}

export function getCached(name) {
  try {
    const raw = sessionStorage.getItem(cacheKey(name));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - parsed.ts > CACHE_TTL) {
      sessionStorage.removeItem(cacheKey(name));
      return null;
    }
    return parsed.data;
  } catch (e) {
    try { sessionStorage.removeItem(cacheKey(name)); } catch (_) {}
    return null;
  }
}

export function setCached(name, data) {
  try {
    sessionStorage.setItem(cacheKey(name), JSON.stringify({ ts: Date.now(), data }));
  } catch (e) {}
}

export function clearCache() {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(CACHE_PREFIX)) sessionStorage.removeItem(key);
    }
  } catch (e) {}
}

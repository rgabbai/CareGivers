type CacheEntry<T> = { value: T; expires: number }

const store = new Map<string, CacheEntry<unknown>>()
const DEFAULT_TTL = Number(process.env.CACHE_TTL_MS || 10_000)

export function getCache<T>(key: string): T | undefined {
  const entry = store.get(key)
  if (!entry) return undefined
  if (Date.now() > entry.expires) {
    store.delete(key)
    return undefined
  }
  return entry.value as T
}

export function setCache<T>(key: string, value: T, ttlMs: number = DEFAULT_TTL) {
  store.set(key, { value, expires: Date.now() + ttlMs })
}

export function invalidate(key: string) {
  store.delete(key)
}

export function invalidatePrefix(prefix: string) {
  for (const k of Array.from(store.keys())) {
    if (k.startsWith(prefix)) store.delete(k)
  }
}


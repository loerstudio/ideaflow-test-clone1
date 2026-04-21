import '@testing-library/jest-dom'

// jsdom ships a localStorage *object* but under vitest the prototype methods
// come through as undefined. Install a minimal in-memory implementation so
// tests that exercise persistence can run. Reset is still per-test via
// beforeEach in those files.
function installStorage(kind: 'localStorage' | 'sessionStorage') {
  const store = new Map<string, string>()
  const api: Storage = {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) as string) : null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
  Object.defineProperty(window, kind, {
    configurable: true,
    enumerable: true,
    value: api,
  })
}

installStorage('localStorage')
installStorage('sessionStorage')

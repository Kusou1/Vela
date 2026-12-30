// The host selects serializable state and defines how to restore it.
export function snapshots(key, storage = localStorage) {
  function read() {
    try {
      return JSON.parse(storage.getItem(key)) || {}
    } catch {
      return {}
    }
  }
  return {
    read,
    save(slot, data) {
      const next = { ...read(), [slot]: data }
      storage.setItem(key, JSON.stringify(next))
      return next
    }
  }
}

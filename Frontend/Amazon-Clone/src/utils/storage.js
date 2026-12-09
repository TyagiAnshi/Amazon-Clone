// Whether the last save worked. Components subscribe so they can warn the user.
let saveFailed = false
const listeners = new Set()
const setSaveFailed = (value) => {
  if (value === saveFailed) return
  saveFailed = value
  listeners.forEach((l) => l())
}
export const getSaveFailed = () => saveFailed
export const subscribeSaveStatus = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function parseJson(text) {
  try {
    return JSON.parse(text)
  } catch (err) {
    console.warn('Ignoring unreadable saved data:', err.name)
    return null
  }
}

export function readStore(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? parseJson(raw) : null
  } catch (err) {
    console.warn('Saved data unavailable:', err.name)
    return null
  }
}

// Private mode or a full quota makes this fail; the app keeps working in memory and shows a warning
export function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    setSaveFailed(false)
  } catch (err) {
    console.warn('Could not save data:', err.name)
    setSaveFailed(true)
  }
}

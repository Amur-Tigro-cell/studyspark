const STORAGE_KEY = 'studybuddy.notesLibrary.v1'
export const NOTES_LIBRARY_EVENT = 'studybuddy:notes-library-updated'

const isBrowser = typeof window !== 'undefined'
let currentOwnerId = null

const resolveStorageKey = () => {
  if (!currentOwnerId) return STORAGE_KEY
  return `${STORAGE_KEY}::${currentOwnerId}`
}

const normalizeOwnerId = (value) => {
  if (!value) return null
  return String(value).trim() || null
}

export const setNotesOwner = (ownerId) => {
  const normalized = normalizeOwnerId(ownerId)
  if (normalized === currentOwnerId) {
    return
  }
  currentOwnerId = normalized
  broadcast(safeRead())
}

const safeRead = () => {
  if (!isBrowser) return []
  try {
    const raw = window.localStorage.getItem(resolveStorageKey())
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('Unable to parse notes library', error)
    return []
  }
}

const broadcast = (entries) => {
  if (!isBrowser || typeof window.dispatchEvent !== 'function') return
  window.dispatchEvent(new CustomEvent(NOTES_LIBRARY_EVENT, { detail: entries }))
}

const persist = (entries) => {
  if (!isBrowser) return
  window.localStorage.setItem(resolveStorageKey(), JSON.stringify(entries))
  broadcast(entries)
}

export const getSavedNotes = () => safeRead()

export const hydrateNotes = (entries = []) => {
  const normalized = Array.isArray(entries) ? entries.slice(0, 30) : []
  persist(normalized)
  return normalized
}

export const saveNotesEntry = ({ topic, content }) => {
  const trimmedTopic = topic?.trim()
  const trimmedContent = content?.trim()
  if (!trimmedTopic || !trimmedContent) {
    return safeRead()
  }
  const entry = {
    id: (isBrowser && window.crypto?.randomUUID?.()) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    topic: trimmedTopic,
    content: trimmedContent,
    savedAt: new Date().toISOString(),
    ownerId: currentOwnerId,
  }
  const next = [entry, ...safeRead()].slice(0, 30)
  persist(next)
  return next
}

export const clearNotesLibrary = () => {
  if (!isBrowser) return []
  window.localStorage.removeItem(resolveStorageKey())
  broadcast([])
  return []
}

import {
  SESSIONS_EVENT,
  clearSessions,
  getStoredSessions,
  hydrateSessions,
} from './sessionService'
import { XP_EVENT, clearXp, getRawXpState, hydrateXpState } from './xpService'
import {
  NOTES_LIBRARY_EVENT,
  clearNotesLibrary,
  getSavedNotes,
  hydrateNotes,
} from './notesLibraryService'
import { loadUserProgressSnapshot, saveUserProgressSnapshot } from './userProgressVault'

const isBrowser = typeof window !== 'undefined'

let activeUser = null
let listenersBound = false
let isHydrating = false
let saveHandle = null

const attachmentDelay = 400

const captureSnapshot = () => ({
  version: 1,
  sessions: getStoredSessions(),
  xp: getRawXpState(),
  notes: getSavedNotes(),
  updatedAt: new Date().toISOString(),
})

const applySnapshot = (snapshot) => {
  if (!snapshot) return
  isHydrating = true
  try {
    if (Array.isArray(snapshot.sessions)) {
      hydrateSessions(snapshot.sessions)
    }
    if (snapshot.xp && typeof snapshot.xp === 'object') {
      hydrateXpState(snapshot.xp)
    }
    if (Array.isArray(snapshot.notes)) {
      hydrateNotes(snapshot.notes)
    }
  } finally {
    isHydrating = false
  }
}

const persistSnapshot = async () => {
  if (!activeUser?.id || !activeUser?.secret) return
  const snapshot = captureSnapshot()
  await saveUserProgressSnapshot({
    userId: activeUser.id,
    secret: activeUser.secret,
    snapshot,
  })
}

const scheduleSave = () => {
  if (!isBrowser || !activeUser?.id || !activeUser?.secret) return
  if (saveHandle) {
    window.clearTimeout(saveHandle)
  }
  saveHandle = window.setTimeout(() => {
    saveHandle = null
    void persistSnapshot()
  }, attachmentDelay)
}

const handleSyncTrigger = () => {
  if (!isBrowser || isHydrating || !activeUser?.id) return
  scheduleSave()
}

const attachListeners = () => {
  if (!isBrowser || listenersBound) return
  window.addEventListener(SESSIONS_EVENT, handleSyncTrigger)
  window.addEventListener(XP_EVENT, handleSyncTrigger)
  window.addEventListener(NOTES_LIBRARY_EVENT, handleSyncTrigger)
  listenersBound = true
}

const detachListeners = () => {
  if (!isBrowser || !listenersBound) return
  window.removeEventListener(SESSIONS_EVENT, handleSyncTrigger)
  window.removeEventListener(XP_EVENT, handleSyncTrigger)
  window.removeEventListener(NOTES_LIBRARY_EVENT, handleSyncTrigger)
  listenersBound = false
}

export const initializeProgressSync = async (session) => {
  if (!isBrowser || !session?.id || !session?.secret) return
  const sameUser = activeUser?.id === session.id
  activeUser = session
  attachListeners()
  if (sameUser) {
    scheduleSave()
    return
  }

  const storedSnapshot = await loadUserProgressSnapshot({
    userId: session.id,
    secret: session.secret,
  })

  if (storedSnapshot && (Array.isArray(storedSnapshot.sessions) || storedSnapshot.xp)) {
    applySnapshot(storedSnapshot)
  } else {
    await persistSnapshot()
  }
}

export const teardownProgressSync = async ({ resetCaches = false } = {}) => {
  if (saveHandle && isBrowser) {
    window.clearTimeout(saveHandle)
    saveHandle = null
  }
  const previousUser = activeUser
  detachListeners()
  activeUser = null

  if (previousUser?.id && previousUser?.secret) {
    await saveUserProgressSnapshot({
      userId: previousUser.id,
      secret: previousUser.secret,
      snapshot: captureSnapshot(),
    })
  }

  if (resetCaches) {
    clearSessions()
    clearXp()
    clearNotesLibrary()
  }
}

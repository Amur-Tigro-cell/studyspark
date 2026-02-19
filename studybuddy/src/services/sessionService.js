import { awardStudyXp } from './xpService'
import { computeStreakMetrics } from './gamificationService'

const STORAGE_KEY = 'studybuddy.sessions.v1'
export const SESSIONS_EVENT = 'studybuddy:sessions-updated'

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

export const setSessionOwner = (ownerId) => {
  const normalized = normalizeOwnerId(ownerId)
  if (normalized === currentOwnerId) {
    return
  }
  currentOwnerId = normalized
  broadcastSessions(getStoredSessions())
}

const broadcastSessions = (sessions) => {
  if (!isBrowser || typeof window.dispatchEvent !== 'function') return
  window.dispatchEvent(new CustomEvent(SESSIONS_EVENT, { detail: sessions }))
}

const normalizeDate = (value) => {
  if (!value) return new Date().toISOString().split('T')[0]
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString().split('T')[0]
  }
  return parsed.toISOString().split('T')[0]
}

const normalizeMinutes = (value) => {
  const parsed = Number(value)
  if (Number.isNaN(parsed) || parsed < 0) return 0
  return Math.round(parsed)
}

const normalizeScore = (value) => {
  if (typeof value === 'undefined' || value === null) return 0
  const parsed = Number(value)
  if (Number.isNaN(parsed)) return 0
  return Math.max(0, Math.min(100, Math.round(parsed)))
}

const safeParse = (raw) => {
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('Unable to parse stored sessions', error)
    return []
  }
}

export const getStoredSessions = () => {
  if (!isBrowser) return []
  const raw = window.localStorage.getItem(resolveStorageKey())
  if (!raw) return []
  return safeParse(raw)
}

export const persistSessions = (sessions) => {
  if (!isBrowser) return
  window.localStorage.setItem(resolveStorageKey(), JSON.stringify(sessions))
}

export const hydrateSessions = (sessions = []) => {
  if (!isBrowser) return []
  const normalized = Array.isArray(sessions) ? sessions.slice(0, 50) : []
  persistSessions(normalized)
  broadcastSessions(normalized)
  return normalized
}

const buildSession = ({ topic = '', timeSpent = 0, quizScore = 0, date }) => ({
  id: (isBrowser && window.crypto?.randomUUID?.()) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  topic: topic.trim(),
  timeSpent: normalizeMinutes(timeSpent),
  quizScore: normalizeScore(quizScore),
  date: normalizeDate(date),
  createdAt: new Date().toISOString(),
  ownerId: currentOwnerId,
})

const awardSessionXp = (session, sessions) => {
  try {
    const streakMetrics = computeStreakMetrics(sessions)
    const streakBonus = streakMetrics.current >= 2 ? streakMetrics.current * 5 : 0
    return awardStudyXp({
      minutes: session.timeSpent,
      quizScore: session.quizScore,
      streakBonus,
    })
  } catch (error) {
    console.warn('Unable to award XP for study session', error)
    return null
  }
}

export const addSession = (sessionInput) => {
  const entry = buildSession(sessionInput)
  const existing = getStoredSessions()
  const nextSessions = [entry, ...existing].slice(0, 50)
  persistSessions(nextSessions)
  broadcastSessions(nextSessions)
  const xpAward = awardSessionXp(entry, nextSessions)
  return { sessions: nextSessions, xpAward }
}

export const saveStudySession = ({ topic, timeSpent, date, quizScore }) =>
  addSession({ topic, timeSpent, date, quizScore })

export const clearSessions = () => {
  if (!isBrowser) return []
  window.localStorage.removeItem(resolveStorageKey())
  broadcastSessions([])
  return []
}

const STORAGE_KEY = 'studybuddy.xp.v1'
export const XP_EVENT = 'studybuddy:xp-updated'

const isBrowser = typeof window !== 'undefined'
const HISTORY_LIMIT = 30
const LEVEL_BASE = 500
const LEVEL_GROWTH = 1.35

const defaultState = {
  totalXp: 0,
  history: [],
}

const readState = () => {
  if (!isBrowser) return { ...defaultState }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaultState }
    const parsed = JSON.parse(raw)
    return {
      totalXp: Number(parsed.totalXp) || 0,
      history: Array.isArray(parsed.history) ? parsed.history : [],
    }
  } catch (error) {
    console.warn('Unable to read XP state', error)
    return { ...defaultState }
  }
}

const persistState = (state) => {
  if (!isBrowser) return
  const payload = JSON.stringify({ totalXp: state.totalXp, history: state.history })
  window.localStorage.setItem(STORAGE_KEY, payload)
  if (typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(XP_EVENT, { detail: buildSnapshot(state) }))
  }
}

const generateId = () => (isBrowser && window.crypto?.randomUUID?.()) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const deriveLevel = (totalXp) => {
  let threshold = LEVEL_BASE
  let remaining = Math.max(0, totalXp)
  let level = 1

  while (remaining >= threshold) {
    remaining -= threshold
    level += 1
    threshold = Math.round(threshold * LEVEL_GROWTH)
  }

  return {
    level,
    levelThreshold: threshold,
    xpIntoLevel: remaining,
    xpToNext: Math.max(threshold - remaining, 0),
  }
}

const buildSnapshot = (state) => {
  const baseState = state || defaultState
  const levelData = deriveLevel(baseState.totalXp)
  const progressPercent = levelData.levelThreshold
    ? Math.min(100, Math.round((levelData.xpIntoLevel / levelData.levelThreshold) * 100))
    : 0

  return {
    totalXp: baseState.totalXp,
    history: baseState.history || [],
    ...levelData,
    progressPercent,
  }
}

export const getXpSnapshot = () => buildSnapshot(readState())

export const getRawXpState = () => ({ ...readState() })

export const awardXp = ({ amount = 0, source = 'general', note = '' } = {}) => {
  if (!isBrowser) {
    return { snapshot: buildSnapshot(defaultState), awardedXp: 0, leveledUp: false }
  }

  const safeAmount = Math.max(0, Math.round(amount))
  if (!safeAmount) {
    return { snapshot: buildSnapshot(readState()), awardedXp: 0, leveledUp: false }
  }

  const previousState = readState()
  const previousSnapshot = buildSnapshot(previousState)
  const event = {
    id: generateId(),
    amount: safeAmount,
    source,
    note,
    timestamp: new Date().toISOString(),
  }

  const nextState = {
    totalXp: previousState.totalXp + safeAmount,
    history: [event, ...(previousState.history || [])].slice(0, HISTORY_LIMIT),
  }

  persistState(nextState)
  const nextSnapshot = buildSnapshot(nextState)

  return {
    snapshot: nextSnapshot,
    awardedXp: safeAmount,
    leveledUp: nextSnapshot.level > previousSnapshot.level,
  }
}

export const awardStudyXp = ({ minutes = 0, quizScore = 0, streakBonus = 0 } = {}) => {
  const effortXp = Math.max(15, Math.round(minutes * 3))
  const quizXp = quizScore ? Math.max(0, Math.round((quizScore - 50) / 2)) : 0
  const streakXp = Math.max(0, Math.round(streakBonus))
  const totalAward = effortXp + quizXp + streakXp

  return awardXp({
    amount: totalAward,
    source: 'study',
    note: `${minutes}m focus · ${quizScore}% quiz${streakXp ? ` · +${streakXp} streak` : ''}`,
  })
}

export const awardQuizXp = ({ correct = false, topic = '' } = {}) => {
  const base = correct ? 60 : 30
  const masteryBonus = correct ? 25 : 0

  return awardXp({
    amount: base + masteryBonus,
    source: 'quiz',
    note: correct ? `Mastered ${topic || 'quiz'}` : `Attempted ${topic || 'quiz'}`,
  })
}

export const hydrateXpState = (nextState = {}) => {
  if (!isBrowser) return buildSnapshot(defaultState)
  const safeState = {
    totalXp: Math.max(0, Number(nextState.totalXp) || 0),
    history: Array.isArray(nextState.history) ? nextState.history.slice(0, HISTORY_LIMIT) : [],
  }
  persistState(safeState)
  return buildSnapshot(safeState)
}

export const clearXp = () => {
  if (!isBrowser) return buildSnapshot(defaultState)
  window.localStorage.removeItem(STORAGE_KEY)
  const resetState = { ...defaultState }
  persistState(resetState)
  return buildSnapshot(resetState)
}

const STORAGE_KEY = 'studybuddy.daily-goal.v1'
export const DAILY_GOAL_EVENT = 'studybuddy:daily-goal-updated'

const isBrowser = typeof window !== 'undefined'
const MIN_GOAL = 15
const MAX_GOAL = 600

const defaultGoal = {
  minutes: 90,
  lastUpdated: null,
}

const clampGoal = (value) => {
  const parsed = Number(value)
  if (Number.isNaN(parsed) || parsed <= 0) {
    return defaultGoal.minutes
  }
  return Math.min(MAX_GOAL, Math.max(MIN_GOAL, Math.round(parsed)))
}

const emitUpdate = (payload) => {
  if (!isBrowser || typeof window.dispatchEvent !== 'function') return
  window.dispatchEvent(new CustomEvent(DAILY_GOAL_EVENT, { detail: payload }))
}

export const getDailyGoal = () => {
  if (!isBrowser) return { ...defaultGoal }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaultGoal }
    const parsed = JSON.parse(raw)
    const minutes = clampGoal(parsed.minutes)
    const lastUpdated = parsed.lastUpdated || null
    return { minutes, lastUpdated }
  } catch (error) {
    console.warn('Unable to read daily goal store', error)
    return { ...defaultGoal }
  }
}

export const saveDailyGoal = (minutes) => {
  if (!isBrowser) return { ...defaultGoal }
  const safeMinutes = clampGoal(minutes)
  const payload = {
    minutes: safeMinutes,
    lastUpdated: new Date().toISOString(),
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  emitUpdate(payload)
  return payload
}

export const clearDailyGoal = () => {
  if (!isBrowser) return { ...defaultGoal }
  window.localStorage.removeItem(STORAGE_KEY)
  emitUpdate({ ...defaultGoal })
  return { ...defaultGoal }
}

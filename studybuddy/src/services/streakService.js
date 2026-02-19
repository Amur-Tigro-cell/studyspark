import { computeStreakMetrics } from './gamificationService'

const DAY_MS = 24 * 60 * 60 * 1000

const REWARD_TIERS = [
  { id: 'bronze', days: 3, title: 'Bronze Spark', reward: '+25 XP bonus' },
  { id: 'silver', days: 7, title: 'Silver Blaze', reward: '+75 XP & flashcard boost' },
  { id: 'gold', days: 14, title: 'Gold Inferno', reward: '+150 XP & priority badge' },
]

const toDayNumber = (value) => {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null
  const normalized = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
  return Math.floor(normalized.getTime() / DAY_MS)
}

const buildTimeline = (sessions, windowSize = 7) => {
  const today = new Date()
  const studiedDays = new Set(
    sessions
      .map((session) => session.date || session.createdAt)
      .map((value) => toDayNumber(value))
      .filter((value) => typeof value === 'number'),
  )

  return Array.from({ length: windowSize })
    .map((_, index) => {
      const day = new Date(today.getTime() - (windowSize - index - 1) * DAY_MS)
      const dayNumber = toDayNumber(day)
      const isoDate = day.toISOString().split('T')[0]
      return {
        date: isoDate,
        label: day.toLocaleDateString(undefined, { weekday: 'short' }),
        studied: studiedDays.has(dayNumber),
        isToday: index === windowSize - 1,
      }
    })
}

const buildRewardStatus = (currentStreak) => {
  const tiers = REWARD_TIERS.map((tier) => ({
    ...tier,
    achieved: currentStreak >= tier.days,
    progress: Math.min(100, Math.round((currentStreak / tier.days) * 100)),
  }))

  const nextTier = tiers.find((tier) => !tier.achieved) || null
  return { tiers, nextTier }
}

export const buildStreakReport = (sessions = []) => {
  const streakMetrics = computeStreakMetrics(sessions)
  const timeline = buildTimeline(sessions)
  const rewardStatus = buildRewardStatus(streakMetrics.current)

  return {
    currentStreak: streakMetrics.current,
    longestStreak: streakMetrics.longest,
    lastStudyDate: streakMetrics.lastStudyDate,
    timeline,
    rewardStatus,
  }
}

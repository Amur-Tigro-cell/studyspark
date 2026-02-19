import { getStoredSessions } from './sessionService'

const DEFAULT_THRESHOLD = 85
const DEFAULT_MIN_SESSIONS = 1

const normalizeTopic = (topic) => {
  if (typeof topic !== 'string') return 'Untitled topic'
  const trimmed = topic.trim()
  return trimmed || 'Untitled topic'
}

const buildTopicStats = (sessions) =>
  sessions.reduce((acc, session) => {
    const topic = normalizeTopic(session.topic)
    const entry = acc.get(topic) || {
      topic,
      totalScore: 0,
      attempts: 0,
      minutes: 0,
      lastScore: null,
      lastStudiedAt: null,
    }

    const timestamp = session.date || session.createdAt
    const parsed = timestamp ? new Date(timestamp) : null
    const validTimestamp = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : entry.lastStudiedAt
    const quizScore = typeof session.quizScore === 'number' ? session.quizScore : null

    acc.set(topic, {
      ...entry,
      totalScore: quizScore !== null ? entry.totalScore + quizScore : entry.totalScore,
      attempts: quizScore !== null ? entry.attempts + 1 : entry.attempts,
      minutes: entry.minutes + (session.timeSpent || 0),
      lastScore: quizScore !== null ? quizScore : entry.lastScore,
      lastStudiedAt: validTimestamp || entry.lastStudiedAt,
    })

    return acc
  }, new Map())

const determineSeverity = (score) => {
  if (score < 60) return 'critical'
  if (score < 75) return 'warning'
  return 'attention'
}

const buildTip = (averageScore) => {
  if (averageScore < 60) {
    return 'Revisit your notes, regenerate flashcards, and schedule a focused quiz redo.'
  }
  if (averageScore < 75) {
    return 'Blend a quick recap session with spaced flashcards before testing again.'
  }
  return 'Plan a short quiz retake to push this topic above the mastery bar.'
}

export const detectWeakTopics = (
  sessions = getStoredSessions(),
  { threshold = DEFAULT_THRESHOLD, minSessions = DEFAULT_MIN_SESSIONS, limit = 3 } = {},
) => {
  if (!Array.isArray(sessions) || !sessions.length) return []

  const stats = buildTopicStats(sessions)

  return Array.from(stats.values())
    .map((entry) => {
      const averageScore = entry.attempts ? Math.round(entry.totalScore / entry.attempts) : null
      return {
        topic: entry.topic,
        averageScore,
        attempts: entry.attempts,
        minutes: entry.minutes,
        lastScore: entry.lastScore,
        lastStudiedAt: entry.lastStudiedAt,
      }
    })
    .filter((entry) => entry.averageScore !== null && entry.averageScore < threshold && entry.attempts >= minSessions)
    .sort((a, b) => a.averageScore - b.averageScore)
    .slice(0, limit)
    .map((entry) => ({
      ...entry,
      score: entry.averageScore,
      severity: determineSeverity(entry.averageScore),
      tip: buildTip(entry.averageScore),
    }))
}

export default detectWeakTopics

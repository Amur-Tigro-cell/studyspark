import { getXpSnapshot } from './xpService'

const DAY_MS = 24 * 60 * 60 * 1000

const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max)

const toDayNumber = (input) => {
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.floor(normalized.getTime() / DAY_MS)
}

export const computeStreakMetrics = (sessions) => {
  if (!sessions.length) {
    return { current: 0, longest: 0, lastStudyDate: null }
  }

  const uniqueDays = Array.from(
    new Set(
      sessions
        .map((session) => session.date || session.createdAt)
        .map((value) => toDayNumber(value))
        .filter((value) => typeof value === 'number'),
    ),
  )

  if (!uniqueDays.length) {
    return { current: 0, longest: 0, lastStudyDate: null }
  }

  uniqueDays.sort((a, b) => a - b)
  const todayNumber = toDayNumber(new Date())

  // Longest streak
  let longest = 1
  let currentRun = 1
  for (let index = 1; index < uniqueDays.length; index += 1) {
    if (uniqueDays[index] === uniqueDays[index - 1] + 1) {
      currentRun += 1
      longest = Math.max(longest, currentRun)
    } else {
      currentRun = 1
    }
  }

  // Current streak (must include today or yesterday)
  const uniqueDesc = [...uniqueDays].sort((a, b) => b - a)
  let current = 0
  if (todayNumber - uniqueDesc[0] <= 1) {
    current = 1
    let pointer = uniqueDesc[0]
    for (let index = 1; index < uniqueDesc.length; index += 1) {
      if (uniqueDesc[index] === pointer - 1) {
        current += 1
        pointer = uniqueDesc[index]
      } else if (uniqueDesc[index] < pointer - 1) {
        break
      }
    }
  }

  const lastStudyDay = uniqueDays[uniqueDays.length - 1]
  const lastStudyDate = new Date(lastStudyDay * DAY_MS).toISOString()

  return { current, longest, lastStudyDate }
}

const badgeDefinitions = [
  {
    id: 'first-rep',
    title: 'First Spark',
    description: 'Log your first study session.',
    isUnlocked: ({ sessionCount }) => sessionCount >= 1,
  },
  {
    id: 'focus-120',
    title: 'Deep Focus 120',
    description: 'Accumulate 120 minutes of focus time.',
    isUnlocked: ({ totalMinutes }) => totalMinutes >= 120,
  },
  {
    id: 'accuracy-85',
    title: 'Sharp Thinker',
    description: 'Keep your average quiz score at 85% or better.',
    isUnlocked: ({ averageScore }) => averageScore >= 85,
  },
  {
    id: 'streak-3',
    title: 'Streak Runner',
    description: 'Maintain a 3-day learning streak.',
    isUnlocked: ({ streakDays }) => streakDays >= 3,
  },
  {
    id: 'marathon-300',
    title: 'Marathon Mind',
    description: 'Log 300+ minutes of total study time.',
    isUnlocked: ({ totalMinutes }) => totalMinutes >= 300,
  },
]

const buildBadges = (stats) =>
  badgeDefinitions.map((badge) => ({
    id: badge.id,
    title: badge.title,
    description: badge.description,
    earned: badge.isUnlocked(stats),
  }))

const achievementDefinitions = [
  {
    id: 'kickoff',
    title: 'First Spark',
    description: 'Log your first study session to light things up.',
    metric: 'sessionCount',
    target: 1,
    unit: 'session',
    category: 'Momentum',
  },
  {
    id: 'consistency-five',
    title: 'Consistent Five',
    description: 'Log study sessions on five different days.',
    metric: 'sessionCount',
    target: 5,
    unit: 'sessions',
    category: 'Momentum',
  },
  {
    id: 'deep-focus-300',
    title: 'Deep Focus 300',
    description: 'Accumulate 300 minutes of logged study time.',
    metric: 'totalMinutes',
    target: 300,
    unit: 'min',
    category: 'Focus',
  },
  {
    id: 'deep-focus-1000',
    title: 'Deep Focus 1000',
    description: 'Reach 1,000 lifetime study minutes.',
    metric: 'totalMinutes',
    target: 1000,
    unit: 'min',
    category: 'Focus',
  },
  {
    id: 'streak-3',
    title: 'Streak Runner',
    description: 'Hold a 3-day learning streak.',
    metric: 'streakDays',
    target: 3,
    unit: 'days',
    category: 'Consistency',
  },
  {
    id: 'streak-7',
    title: 'Weekly Flame',
    description: 'Keep the streak alive for seven days straight.',
    metric: 'streakDays',
    target: 7,
    unit: 'days',
    category: 'Consistency',
  },
  {
    id: 'streak-14',
    title: 'Momentum Architect',
    description: 'Post a longest streak of two weeks.',
    metric: 'longestStreak',
    target: 14,
    unit: 'days',
    category: 'Consistency',
  },
  {
    id: 'quiz-ace',
    title: 'Quiz Ace',
    description: 'Score 90%+ on any logged quiz.',
    metric: 'bestScore',
    target: 90,
    unit: 'score',
    category: 'Mastery',
  },
  {
    id: 'quiz-master',
    title: 'Quiz Mastery',
    description: 'Earn 10 mastery-level quiz results (≥85%).',
    metric: 'quizMastered',
    target: 10,
    unit: 'quizzes',
    category: 'Mastery',
  },
  {
    id: 'quiz-committed',
    title: 'Quiz Committed',
    description: 'Complete 15 tracked quizzes.',
    metric: 'quizAttempts',
    target: 15,
    unit: 'quizzes',
    category: 'Mastery',
  },
  {
    id: 'xp-1000',
    title: 'Spark Scholar',
    description: 'Earn your first 1,000 XP.',
    metric: 'totalXp',
    target: 1000,
    unit: 'XP',
    category: 'XP',
  },
  {
    id: 'xp-5000',
    title: 'Luminary',
    description: 'Stack 5,000 lifetime XP.',
    metric: 'totalXp',
    target: 5000,
    unit: 'XP',
    category: 'XP',
  },
]

const getMetricValue = (metrics, metric) => {
  if (!metric) return 0
  return typeof metrics[metric] === 'number' ? metrics[metric] : 0
}

const buildAchievementBadges = (metrics) =>
  achievementDefinitions.map((achievement) => {
    const current = getMetricValue(metrics, achievement.metric)
    const progress = achievement.target
      ? Math.min(100, Math.round((current / achievement.target) * 100))
      : 100
    return {
      ...achievement,
      current,
      earned: current >= achievement.target,
      remaining: Math.max(achievement.target - current, 0),
      progress,
    }
  })

export const buildGamificationProfile = (sessions = [], xpSnapshotOverride = null) => {
  const xpSnapshot = xpSnapshotOverride || getXpSnapshot()
  const xpProfile = {
    xp: xpSnapshot.totalXp,
    level: xpSnapshot.level,
    nextLevelTarget: xpSnapshot.levelThreshold,
    xpToNext: xpSnapshot.xpToNext,
    levelProgress: xpSnapshot.progressPercent,
    xpIntoLevel: xpSnapshot.xpIntoLevel,
    xpHistory: xpSnapshot.history,
  }

  const totals = sessions.reduce(
    (acc, session) => {
      const hasScore = typeof session.quizScore === 'number' && !Number.isNaN(session.quizScore)
      const score = hasScore ? session.quizScore : 0
      return {
        minutes: acc.minutes + session.timeSpent,
        quizSum: acc.quizSum + score,
        quizAttempts: acc.quizAttempts + (hasScore ? 1 : 0),
        quizMastered: acc.quizMastered + (hasScore && score >= 85 ? 1 : 0),
        bestScore: hasScore ? Math.max(acc.bestScore, score) : acc.bestScore,
      }
    },
    { minutes: 0, quizSum: 0, quizAttempts: 0, quizMastered: 0, bestScore: 0 },
  )

  const sessionCount = sessions.length
  const averageScore = totals.quizAttempts ? Math.round(totals.quizSum / totals.quizAttempts) : 0
  const streakMetrics = computeStreakMetrics(sessions)

  const stats = {
    sessionCount,
    totalMinutes: totals.minutes,
    averageScore,
    streakDays: streakMetrics.current,
    quizMastered: totals.quizMastered,
    quizAttempts: totals.quizAttempts,
    bestScore: totals.bestScore,
  }

  const achievementMetrics = {
    ...stats,
    longestStreak: streakMetrics.longest,
    totalXp: xpSnapshot.totalXp,
  }

  const achievements = buildAchievementBadges(achievementMetrics)

  return {
    ...xpProfile,
    streakDays: streakMetrics.current,
    longestStreak: streakMetrics.longest,
    lastStudyDate: streakMetrics.lastStudyDate,
    badges: buildBadges(stats),
    achievements,
    stats,
  }
}
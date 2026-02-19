import { useEffect, useMemo, useState } from 'react'
import { getStoredSessions, SESSIONS_EVENT } from '../../services/sessionService'
import { detectWeakTopics } from '../../services/topicInsights'

const formatHours = (minutes) => {
  if (!minutes) return '0 min'
  if (minutes < 60) return `${minutes} min`
  const hours = minutes / 60
  return `${hours.toFixed(hours >= 10 ? 0 : 1)} h`
}

const describeDuration = (minutes) => {
  if (!minutes) return '0 min'
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (!hrs) return `${mins} min`
  if (!mins) return `${hrs} hr${hrs > 1 ? 's' : ''}`
  return `${hrs}h ${mins}m`
}

const formatActivityDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const defaultImprovements = [
  {
    topic: 'Pick a focus topic',
    score: '--',
    tip: 'Log a study sprint so we can highlight your next best move.',
  },
]

const WEEK_IN_MS = 1000 * 60 * 60 * 24 * 7
const WEEKLY_GOAL_MINUTES = 5 * 60

const getSessionTimestamp = (session) => {
  if (!session) return null
  const raw = session.date || session.createdAt
  if (!raw) return null
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.getTime()
}

const Dashboard = ({ onNavigate }) => {
  const [sessions, setSessions] = useState(() => getStoredSessions())

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleSessions = (event) => {
      if (event?.detail) {
        setSessions(event.detail)
        return
      }
      setSessions(getStoredSessions())
    }
    window.addEventListener(SESSIONS_EVENT, handleSessions)
    return () => window.removeEventListener(SESSIONS_EVENT, handleSessions)
  }, [])

  const summary = useMemo(() => {
    const baseline = {
      studyMinutes: 0,
      studyHoursLabel: '0 min logged',
      weeklyMinutes: 0,
      weeklyMinutesLabel: '0 min',
      weeklyGoalMinutes: WEEKLY_GOAL_MINUTES,
      weeklyGoalLabel: `${Math.round(WEEKLY_GOAL_MINUTES / 60)} h target`,
      weeklyProgress: 0,
      completedTopics: 0,
      topicsCompletedThisWeek: 0,
      topTopics: [],
      averageScore: 0,
      bestScore: 0,
      lastScore: null,
      quizzesTaken: 0,
      scoreMessage: 'Take a quiz to set your baseline.',
      quizTrend: [],
      improvementAreas: defaultImprovements,
    }

    if (!sessions.length) {
      return baseline
    }

    const totalMinutes = sessions.reduce((total, session) => total + session.timeSpent, 0)
    const uniqueTopics = Array.from(
      new Set(sessions.map((session) => session.topic?.trim()).filter(Boolean)),
    )

    const now = Date.now()
    const weekAgo = now - WEEK_IN_MS

    const weeklyMinutes = sessions.reduce((total, session) => {
      const timestamp = getSessionTimestamp(session)
      if (!timestamp || timestamp < weekAgo) return total
      return total + session.timeSpent
    }, 0)

    const weeklyTopics = new Set(
      sessions
        .filter((session) => {
          const timestamp = getSessionTimestamp(session)
          return timestamp && timestamp >= weekAgo
        })
        .map((session) => session.topic?.trim())
        .filter(Boolean),
    )

    const topicMap = sessions.reduce((map, session) => {
      const key = session.topic?.trim() || 'Untitled topic'
      const existing = map.get(key) || { score: 0, count: 0, minutes: 0 }
      map.set(key, {
        score: existing.score + (session.quizScore || 0),
        count: existing.count + 1,
        minutes: existing.minutes + session.timeSpent,
      })
      return map
    }, new Map())

    const topTopics = Array.from(topicMap.entries())
      .sort((a, b) => b[1].minutes - a[1].minutes)
      .slice(0, 4)
      .map(([topic, data]) => ({
        topic,
        sessions: data.count,
        minutes: data.minutes,
        minutesLabel: describeDuration(data.minutes),
        averageScore: data.count ? Math.round(data.score / data.count) : 0,
      }))

    const weakTopics = detectWeakTopics(sessions, { limit: 3 })

    const fallbackImprovements = weakTopics.length
      ? weakTopics
      : topTopics.slice(0, 3).map((topic) => ({
          topic: topic.topic,
          score: topic.averageScore,
          minutes: topic.minutes,
          tip: 'Great momentum—push for a stretch quiz to raise the ceiling.',
        }))

    const scoredSessions = sessions.filter(
      (session) => typeof session.quizScore === 'number' && !Number.isNaN(session.quizScore),
    )
    const quizScores = scoredSessions.map((session) => Math.round(session.quizScore))
    const averageScore = quizScores.length
      ? Math.round(quizScores.reduce((total, score) => total + score, 0) / quizScores.length)
      : 0
    const bestScore = quizScores.length ? Math.max(...quizScores) : 0
    const lastScore = quizScores.length ? quizScores[0] : null
    const quizTrend = scoredSessions
      .slice(0, 6)
      .map((session) => {
        const timestamp = getSessionTimestamp(session)
        return {
          id: session.id,
          topic: session.topic?.trim() || 'Untitled topic',
          score: Math.round(session.quizScore),
          progress: Math.min(100, Math.max(0, Math.round(session.quizScore))),
          label: timestamp
            ? new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
            : '—',
        }
      })
      .reverse()

    const weeklyProgress = WEEKLY_GOAL_MINUTES
      ? Math.min(100, Math.round((weeklyMinutes / WEEKLY_GOAL_MINUTES) * 100))
      : 0

    return {
      ...baseline,
      studyMinutes: totalMinutes,
      studyHoursLabel: formatHours(totalMinutes),
      weeklyMinutes,
      weeklyMinutesLabel: describeDuration(weeklyMinutes),
      weeklyProgress,
      completedTopics: uniqueTopics.length,
      topicsCompletedThisWeek: weeklyTopics.size,
      topTopics,
      averageScore,
      bestScore,
      lastScore,
      quizzesTaken: quizScores.length,
      scoreMessage: quizScores.length ? `Last quiz ${lastScore ?? '--'}% · Goal 85%` : baseline.scoreMessage,
      quizTrend,
      improvementAreas: fallbackImprovements.length ? fallbackImprovements : defaultImprovements,
    }
  }, [sessions])

  const recentSessions = useMemo(() => sessions.slice(0, 4), [sessions])
  const trackItems = summary.topTopics.length ? summary.topTopics.slice(0, 4) : defaultImprovements
  const quickActions = useMemo(
    () => [
      {
        id: 'study-workspace',
        title: 'Open study workspace',
        description: 'Queue a topic and flow through notes, cards, and quizzes without losing context.',
        cta: 'Go to workspace',
        target: 'study',
        accent: 'workspace',
      },
      {
        id: 'log-session',
        title: 'Log a new session',
        description: 'Record time, quiz score, and topic to keep streaks accurate.',
        cta: 'Log session',
        target: 'study',
        accent: 'session',
      },
      {
        id: 'flashcards',
        title: 'Regenerate flashcards',
        description: 'Pull a fresh deck with spaced repetition labels for your next review block.',
        cta: 'Open flashcards',
        target: 'flashcards',
        accent: 'flashcards',
      },
      {
        id: 'quiz-drill',
        title: 'Run a mastery quiz',
        description: 'Challenge yourself with scenario-based checks and capture the feedback summary.',
        cta: 'Start quiz',
        target: 'quiz',
        accent: 'quiz',
      },
    ],
    [],
  )

  const handleQuickAction = (target) => {
    if (!target || typeof onNavigate !== 'function') return
    onNavigate(target)
  }

  return (
    <section className="dashboard">
      <section className="progress-dashboard">
        <div className="progress-dashboard__header">
          <div>
            <p className="eyebrow">Progress dashboard</p>
            <p className="progress-dashboard__title">Study momentum at a glance</p>
          </div>
          <p className="progress-dashboard__summary">
            Hours, topics, and quiz stats update automatically after each logged session.
          </p>
        </div>

        <div className="progress-dashboard__grid">
          <article className="performance-card">
            <p className="performance-card__label">Study hours</p>
            <p className="performance-card__value">{summary.studyHoursLabel}</p>
            <p className="performance-card__trend">{summary.weeklyMinutesLabel} this week · {summary.weeklyGoalLabel}</p>
            <div className="progress-bar" aria-label="Weekly goal progress">
              <span className="progress-bar__fill" style={{ width: `${summary.weeklyProgress}%` }} />
            </div>
          </article>

          <article className="performance-card">
            <p className="performance-card__label">Topics completed</p>
            <p className="performance-card__value">{summary.completedTopics}</p>
            <p className="performance-card__trend">{summary.topicsCompletedThisWeek} new this week</p>
            <div className="progress-bar" aria-label="Topics progress indicator">
              <span
                className="progress-bar__fill"
                style={{ width: `${Math.min(100, summary.topicsCompletedThisWeek * 20) || 4}%` }}
              />
            </div>
          </article>

          <article className="performance-card">
            <p className="performance-card__label">Quiz performance</p>
            <p className="performance-card__value">{summary.averageScore}% avg</p>
            <p className="performance-card__trend">
              Best {summary.bestScore}% · Last {summary.lastScore !== null ? `${summary.lastScore}%` : '--'}
            </p>
            <div className="progress-bar" aria-label="Quiz average indicator">
              <span className="progress-bar__fill" style={{ width: `${summary.averageScore}%` }} />
            </div>
          </article>
        </div>

        <div>
          <p className="eyebrow">Weekly focus</p>
          {trackItems.length ? (
            <div className="progress-dashboard__tracks">
              {trackItems.map((topic) => (
                <div key={topic.topic} className="progress-track">
                  <div className="progress-track__label">
                    <span>{topic.topic}</span>
                    <span>
                      {topic.minutesLabel || topic.tip || (typeof topic.score === 'number' ? `Avg ${topic.score}%` : '--')}
                    </span>
                  </div>
                  <div className="progress-bar" aria-label={`${topic.topic} progress`}>
                    <span
                      className="progress-bar__fill"
                      style={{ width: `${Math.min(100, Math.max(4, topic.averageScore || topic.score || 50))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">Log a study session to surface topic momentum.</p>
          )}
        </div>

        <div className="progress-dashboard__chart" role="img" aria-label="Chart placeholder">
          <div>
            <p className="eyebrow">Simple chart placeholder</p>
            <p>Hook up your preferred chart library to show XP trends or quiz deltas.</p>
          </div>
        </div>
      </section>

      <div className="dashboard__layout">
        <div className="dashboard__column dashboard__column--main">
          <div className="dashboard__slices">
            <section className="card-slice topics-progress">
              <div className="card-slice__header">
                <div>
                  <p className="eyebrow">Topic momentum</p>
                  <h4>Where your hours land</h4>
                </div>
                <p className="muted">Track the most-reviewed subjects to balance your prep.</p>
              </div>
              {summary.topTopics.length ? (
                <ul className="topic-pill-list">
                  {summary.topTopics.map((topic) => (
                    <li key={topic.topic} className="topic-pill">
                      <div>
                        <p className="topic-pill__title">{topic.topic}</p>
                        <p className="muted">{topic.sessions} sessions · {topic.minutesLabel}</p>
                      </div>
                      <span className="topic-pill__badge">Avg {topic.averageScore}%</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Once you log study time, your top focuses will appear here.</p>
              )}
            </section>

            <section className="card-slice quiz-performance">
              <div className="card-slice__header">
                <div>
                  <p className="eyebrow">Quiz performance</p>
                  <h4>Momentum over time</h4>
                </div>
                <p className="muted">Visualize the last six quiz scores.</p>
              </div>
              {summary.quizTrend.length ? (
                <div className="quiz-trend">
                  {summary.quizTrend.map((entry) => (
                    <div key={entry.id} className="quiz-trend__row">
                      <div>
                        <p className="quiz-trend__topic">{entry.topic}</p>
                        <p className="muted">{entry.label}</p>
                      </div>
                      <div className="quiz-trend__bar">
                        <div className="quiz-trend__bar-track">
                          <span className="quiz-trend__bar-fill" style={{ width: `${entry.progress}%` }} />
                        </div>
                        <strong>{entry.score}%</strong>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">Take your first quiz to unlock performance history.</p>
              )}
            </section>
          </div>

          <div className="dashboard__improvements">
            <div className="dashboard__improvements-header">
              <div>
                <p className="eyebrow">Improvement areas</p>
                <h4>Next best reps</h4>
              </div>
              <p className="muted">Use these prompts to decide what to review next.</p>
            </div>
            <div className="improvement-list">
              {(summary.improvementAreas?.length ? summary.improvementAreas : defaultImprovements).map((item) => (
                <article key={item.topic} className="improvement-card">
                  <div>
                    <p className="improvement-card__topic">{item.topic}</p>
                    <p className="improvement-card__score">
                      {typeof item.score === 'number' ? `Avg quiz ${item.score}%` : item.score}
                    </p>
                  </div>
                  <p className="muted">{item.tip}</p>
                </article>
              ))}
            </div>
          </div>
        </div>

        <div className="dashboard__column dashboard__column--side">
          <section className="dashboard-panel recent-activity-card">
            <div className="dashboard-panel__header">
              <div>
                <p className="eyebrow">Recent activity</p>
                <h4>Latest sessions</h4>
              </div>
              <p className="muted">Tracking the last four logs.</p>
            </div>
            {recentSessions.length ? (
              <ul className="recent-activity__list">
                {recentSessions.map((session) => (
                  <li key={session.id} className="recent-activity__item">
                    <div>
                      <p className="recent-activity__topic">{session.topic || 'Untitled topic'}</p>
                      <p className="muted">{formatActivityDate(session.date || session.createdAt)}</p>
                    </div>
                    <div className="recent-activity__metrics">
                      <span>{describeDuration(session.timeSpent)}</span>
                      <span>{session.quizScore}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No activity yet. Log your next study sprint to populate this feed.</p>
            )}
          </section>

          <section className="dashboard-panel quick-actions-card">
            <div className="dashboard-panel__header">
              <div>
                <p className="eyebrow">Quick actions</p>
                <h4>Pick your next move</h4>
              </div>
              <p className="muted">Jump straight into the tool you need.</p>
            </div>
            <div className="quick-actions__list">
              {quickActions.map((action) => (
                <article key={action.id} className={`quick-action ${action.accent ? `quick-action--${action.accent}` : ''}`}>
                  <div>
                    <p className="quick-action__label">{action.title}</p>
                    <p className="muted">{action.description}</p>
                  </div>
                  <button
                    type="button"
                    className="quick-action__button"
                    onClick={() => handleQuickAction(action.target)}
                    disabled={typeof onNavigate !== 'function'}
                  >
                    {action.cta}
                  </button>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}

export default Dashboard

import { useEffect, useMemo, useState } from 'react'
import { buildGamificationProfile } from '../../services/gamificationService'
import { getStoredSessions, SESSIONS_EVENT } from '../../services/sessionService'
import { getXpSnapshot, XP_EVENT } from '../../services/xpService'

const groupAchievements = (achievements = []) => {
  const groups = new Map()
  achievements.forEach((achievement) => {
    const key = achievement.category || 'Milestones'
    const existing = groups.get(key) || { category: key, items: [], earned: 0 }
    existing.items.push(achievement)
    if (achievement.earned) {
      existing.earned += 1
    }
    groups.set(key, existing)
  })
  return Array.from(groups.values()).map((group) => ({
    ...group,
    total: group.items.length,
  }))
}

const formatProgressLabel = (achievement) => {
  const current = Math.min(achievement.current || 0, achievement.target)
  const target = achievement.target || 0
  const unit = achievement.unit ? ` ${achievement.unit}` : ''
  return `${current} / ${target}${unit}`
}

const AchievementsBoard = () => {
  const [sessions, setSessions] = useState(() => getStoredSessions())
  const [xpSnapshot, setXpSnapshot] = useState(() => getXpSnapshot())

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const syncSessions = (event) => {
      if (event?.detail) {
        setSessions(event.detail)
        return
      }
      setSessions(getStoredSessions())
    }
    window.addEventListener(SESSIONS_EVENT, syncSessions)
    return () => window.removeEventListener(SESSIONS_EVENT, syncSessions)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleXp = (event) => {
      if (event?.detail) {
        setXpSnapshot(event.detail)
        return
      }
      setXpSnapshot(getXpSnapshot())
    }
    window.addEventListener(XP_EVENT, handleXp)
    return () => window.removeEventListener(XP_EVENT, handleXp)
  }, [])

  const profile = useMemo(() => buildGamificationProfile(sessions, xpSnapshot), [sessions, xpSnapshot])
  const achievements = profile.achievements || []
  const grouped = useMemo(() => groupAchievements(achievements), [achievements])
  const unlocked = achievements.filter((achievement) => achievement.earned)
  const unlockedPercent = achievements.length ? Math.round((unlocked.length / achievements.length) * 100) : 0
  const nextAchievement = achievements.find((achievement) => !achievement.earned)

  return (
    <section className="card achievements-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">Achievement ladder</p>
          <h3>Celebrate study milestones</h3>
        </div>
        <p className="muted">Badges evolve with your focus time, streaks, quiz mastery, and XP gains.</p>
      </header>

      <div className="achievements-hero">
        <article className="achievements-hero__stat">
          <p className="achievements-hero__label">Badges unlocked</p>
          <h4>{unlocked.length} / {achievements.length || 0}</h4>
          <p className="muted">{profile.xp.toLocaleString()} XP earned so far.</p>
          <div className="achievements-hero__bar">
            <span style={{ width: `${unlockedPercent}%` }} />
          </div>
          <p className="muted">{unlockedPercent}% of milestones complete.</p>
        </article>
        <article className="achievements-hero__next">
          <p className="achievements-hero__label">Next reward</p>
          {nextAchievement ? (
            <>
              <h4>{nextAchievement.title}</h4>
              <p className="muted">{nextAchievement.description}</p>
              <div className="achievements-progress">
                <span style={{ width: `${nextAchievement.progress}%` }} />
              </div>
              <p className="achievements-progress__label">{formatProgressLabel(nextAchievement)}</p>
            </>
          ) : (
            <p className="muted">All achievements unlocked—keep logging sessions for bonus XP drops.</p>
          )}
        </article>
      </div>

      {grouped.length ? (
        <div className="achievement-groups">
          {grouped.map((group) => {
            const completion = group.total ? Math.round((group.earned / group.total) * 100) : 0
            return (
              <article key={group.category} className="achievement-group">
                <div className="achievement-group__header">
                  <div>
                    <p className="eyebrow">{group.category}</p>
                    <h4>{group.earned} / {group.total} complete</h4>
                  </div>
                  <span className="achievement-chip">{completion}% done</span>
                </div>
                <ul className="achievement-grid">
                  {group.items.map((achievement) => (
                    <li
                      key={achievement.id}
                      className={`achievement-card ${achievement.earned ? 'achievement-card--earned' : ''}`}
                    >
                      <div className="achievement-card__body">
                        <div className="achievement-card__heading">
                          <p className="achievement-card__title">{achievement.title}</p>
                          <span className={`achievement-status ${achievement.earned ? 'achievement-status--earned' : ''}`}>
                            {achievement.earned ? 'Unlocked' : `${achievement.progress}%`}
                          </span>
                        </div>
                        <p className="muted">{achievement.description}</p>
                        <div className="achievement-progress">
                          <span style={{ width: `${achievement.progress}%` }} />
                        </div>
                        <p className="achievement-progress__label">{formatProgressLabel(achievement)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="muted">Log your first session to unlock personalized milestones.</p>
      )}
    </section>
  )
}

export default AchievementsBoard

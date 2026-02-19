import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import Layout from './components/Layout/Layout'
import Navbar from './components/Navbar/Navbar'
import Sidebar from './components/Sidebar/Sidebar'
import Login from './pages/Login'
import Signup from './pages/Signup'
import { getCurrentSession, logoutUser } from './services/authService'
import { initializeProgressSync, teardownProgressSync } from './services/studyProgressService'
import { setSessionOwner } from './services/sessionService'
import { setNotesOwner } from './services/notesLibraryService'

const Home = lazy(() => import('./pages/Home'))
const Study = lazy(() => import('./pages/Study'))
const Flashcards = lazy(() => import('./components/Flashcards/Flashcards'))
const Quiz = lazy(() => import('./components/Quiz/Quiz'))
const Dashboard = lazy(() => import('./components/Dashboard/Dashboard'))
const GamificationPanel = lazy(() => import('./components/Gamification/GamificationPanel'))
const StreakTracker = lazy(() => import('./components/StreakTracker/StreakTracker'))
const DailyGoalCard = lazy(() => import('./components/DailyGoal/DailyGoalCard'))
const AchievementsBoard = lazy(() => import('./components/Achievements/AchievementsBoard'))
const FocusMode = lazy(() => import('./pages/FocusMode'))

function App() {
  const [currentUser, setCurrentUser] = useState(() => getCurrentSession())
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [authView, setAuthView] = useState('login')

  useEffect(() => {
    if (currentUser?.id && currentUser?.secret) {
      void initializeProgressSync(currentUser)
      return () => {
        void teardownProgressSync()
      }
    }
    void teardownProgressSync()
    return undefined
  }, [currentUser?.id, currentUser?.secret])

  useEffect(() => {
    const ownerId = currentUser?.id || null
    setSessionOwner(ownerId)
    setNotesOwner(ownerId)
  }, [currentUser?.id])

  const handleNavigate = (page) => {
    const normalized = page === 'home' ? 'dashboard' : page
    setCurrentPage(normalized)
  }

  const handleAuthSuccess = (session) => {
    if (!session) return
    setCurrentUser(session)
    setCurrentPage('dashboard')
  }

  const handleLogout = async () => {
    await teardownProgressSync({ resetCaches: true })
    logoutUser()
    setCurrentUser(null)
    setCurrentPage('dashboard')
    setAuthView('login')
  }

  const renderAuthView = () => {
    if (authView === 'signup') {
      return (
        <Signup
          onAuthSuccess={handleAuthSuccess}
          onNavigateToLogin={() => setAuthView('login')}
        />
      )
    }

    return (
      <Login
        onAuthSuccess={handleAuthSuccess}
        onNavigateToSignup={() => setAuthView('signup')}
      />
    )
  }

  const renderPage = useMemo(() => {
    switch (currentPage) {
      case 'study':
        return <Study />
      case 'flashcards':
        return (
          <section className="page single-tool">
            <header className="page__header">
              <div>
                <p className="eyebrow">Deep recall</p>
                <h2>Flashcards workspace</h2>
              </div>
              <p className="muted">
                Regenerate cards for any topic and tag them Easy or Hard to tune your repetition loop.
              </p>
            </header>
            <Flashcards />
          </section>
        )
      case 'quiz':
        return (
          <section className="page single-tool">
            <header className="page__header">
              <div>
                <p className="eyebrow">Mastery check</p>
                <h2>Quiz drilldown</h2>
              </div>
              <p className="muted">
                Pull fresh scenario-based questions and capture the feedback summary after every attempt.
              </p>
            </header>
            <Quiz />
          </section>
        )
      case 'progress':
        return (
          <section className="page progress-page">
            <Dashboard onNavigate={handleNavigate} />
            <DailyGoalCard />
            <StreakTracker />
            <GamificationPanel />
            <AchievementsBoard />
          </section>
        )
      case 'focus':
        return <FocusMode />
      case 'dashboard':
      default:
        return <Home onNavigateToStudy={() => handleNavigate('study')} />
    }
  }, [currentPage])

  if (!currentUser) {
    return (
      <div className="auth-shell">
        <section className="auth-shell__panel">
          <div>
            <p className="eyebrow">StudyBuddy</p>
            <h1>AI-powered study OS</h1>
            <p className="muted">
              Generate structured notes, flashcards, quizzes, and keep streaks synced in one focused workspace.
            </p>
          </div>
          <ul className="auth-shell__highlights">
            <li>Guided notes + outlines</li>
            <li>Adaptive flashcard queue</li>
            <li>Gamified XP + streaks</li>
          </ul>
        </section>
        <section className="auth-shell__card">{renderAuthView()}</section>
      </div>
    )
  }

  return (
    <Layout
      key={currentUser?.id || 'guest'}
      currentPage={currentPage}
      onNavigate={handleNavigate}
      renderSidebar={(layoutProps) => <Sidebar {...layoutProps} />}
      renderHeader={(layoutProps) => (
        <Navbar
          {...layoutProps}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}
    >
      <Suspense fallback={<p className="muted">Loading workspace...</p>}>
        {renderPage}
      </Suspense>
    </Layout>
  )
}

export default App

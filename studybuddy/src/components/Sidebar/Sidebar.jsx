const navItems = [
  { id: 'dashboard', label: 'Dashboard', hint: 'Overview' },
  { id: 'study', label: 'Study', hint: 'Workspace' },
  { id: 'focus', label: 'Focus mode', hint: 'Deep work' },
  { id: 'flashcards', label: 'Flashcards', hint: 'Rapid recall' },
  { id: 'quiz', label: 'Quiz', hint: 'Mastery check' },
  { id: 'progress', label: 'Progress', hint: 'Trends' },
]

const Sidebar = ({ currentPage, onNavigate, isMobile = false, isVisible = true }) => {
  const sidebarClasses = ['sidebar']

  if (isMobile) {
    sidebarClasses.push('sidebar--floating')
  }

  if (isMobile && !isVisible) {
    sidebarClasses.push('sidebar--hidden')
  }

  return (
    <aside className={sidebarClasses.join(' ')} aria-hidden={isMobile && !isVisible}>
      <div className="sidebar__brand">
        <div className="sidebar__badge">SB</div>
        <div>
          <p className="sidebar__title">StudyBuddy</p>
          <p className="sidebar__subtitle">AI study OS</p>
        </div>
      </div>
      <nav className="sidebar__nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={item.id === currentPage ? 'sidebar__link active' : 'sidebar__link'}
          >
            <span>
              {item.label}
              <small>{item.hint}</small>
            </span>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M13 5l7 7-7 7" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar

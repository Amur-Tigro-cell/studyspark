const navItems = [
  { id: 'home', label: 'Home' },
  { id: 'study', label: 'Study' },
]

const buildInitials = (value) => {
  if (!value) return 'SB'
  const trimmed = value.trim()
  if (!trimmed) return 'SB'
  const parts = trimmed.split(/\s+/)
  const letters = parts.map((part) => part[0]?.toUpperCase() || '').join('')
  return letters.slice(0, 2) || 'SB'
}

const Navbar = ({ currentPage, onNavigate, onToggleSidebar, isSidebarOpen, currentUser, onLogout }) => {
  const showToggle = typeof onToggleSidebar === 'function'
  const initials = buildInitials(currentUser?.name)

  return (
    <header className="navbar">
      <div className="navbar__identity">
        {showToggle && (
          <button
            type="button"
            className="sidebar-toggle"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            aria-expanded={isSidebarOpen}
          >
            <span />
            <span />
            <span />
          </button>
        )}
        <div className="navbar__brand">
          <span className="navbar__badge">SB</span>
          <div>
            <p className="navbar__title">StudyBuddy</p>
            <p className="navbar__subtitle">AI powered study flow</p>
          </div>
        </div>
      </div>
      <div className="navbar__actions">
        <nav className="navbar__links">
          {navItems.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={id === currentPage ? 'navbar__link active' : 'navbar__link'}
              onClick={() => onNavigate(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        {currentUser && (
          <div className="navbar__session">
            <div className="navbar__avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="navbar__user">
              <p>{currentUser.name}</p>
              <small>{currentUser.email}</small>
            </div>
            <button type="button" className="navbar__logout" onClick={onLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

export default Navbar

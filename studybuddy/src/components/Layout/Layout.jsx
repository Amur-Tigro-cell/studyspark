import { useEffect, useState } from 'react'

const Layout = ({ currentPage, onNavigate, children, renderSidebar, renderHeader }) => {
  const [isMobile, setIsMobile] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const navbarPage = currentPage === 'study' || currentPage === 'focus' ? 'study' : 'home'

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined
    }

    const mediaQuery = window.matchMedia('(max-width: 860px)')
    const syncLayoutState = (event) => {
      const mobile = event.matches
      setIsMobile(mobile)
      setIsSidebarOpen(mobile ? false : true)
    }

    syncLayoutState(mediaQuery)
    mediaQuery.addEventListener('change', syncLayoutState)

    return () => mediaQuery.removeEventListener('change', syncLayoutState)
  }, [])

  const handleToggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev)
  }

  const handleNavigate = (page) => {
    onNavigate(page)
    if (isMobile) {
      setIsSidebarOpen(false)
    }
  }

  const sidebarNode =
    typeof renderSidebar === 'function'
      ? renderSidebar({ currentPage, onNavigate: handleNavigate, isMobile, isVisible: isSidebarOpen })
      : null

  const headerNode =
    typeof renderHeader === 'function'
      ? renderHeader({
          currentPage: navbarPage,
          onNavigate: handleNavigate,
          onToggleSidebar: isMobile ? handleToggleSidebar : undefined,
          isSidebarOpen,
        })
      : null

  return (
    <div className="app-layout">
      {sidebarNode}
      {isMobile && isSidebarOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      <div className="app-shell">
        {headerNode}
        <main className="page-container">{children}</main>
      </div>
    </div>
  )
}

export default Layout

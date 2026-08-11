import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { RefreshCw, Settings, Home, Bookmark, Menu, X } from 'lucide-react'
import { useNews } from '../contexts/NewsContext'
import { formatDistanceToNow } from 'date-fns'
import { StorageService } from '../services/storageService'

export default function Header() {
  const location = useLocation()
  const { loading, refreshNews, lastRefresh, filter, setFilter } = useNews()
  const [appName, setAppName] = useState(() => StorageService.getAppName())
  const [bookmarkCount, setBookmarkCount] = useState(() => StorageService.getBookmarks().length)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onAppName = (e) => setAppName(e.detail?.name || StorageService.getAppName())
    const onBookmarks = (e) => setBookmarkCount(e.detail?.bookmarks?.length ?? StorageService.getBookmarks().length)
    const onStorage = (e) => {
      if (e.key === StorageService.KEYS.APP_NAME) setAppName(StorageService.getAppName())
      if (e.key === StorageService.KEYS.BOOKMARKS) setBookmarkCount(StorageService.getBookmarks().length)
    }

    window.addEventListener(StorageService.APP_NAME_EVENT, onAppName)
    window.addEventListener(StorageService.BOOKMARKS_EVENT, onBookmarks)
    window.addEventListener('storage', onStorage)

    return () => {
      window.removeEventListener(StorageService.APP_NAME_EVENT, onAppName)
      window.removeEventListener(StorageService.BOOKMARKS_EVENT, onBookmarks)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const formatLastRefresh = () => {
    if (!lastRefresh) return 'Never'
    try {
      return formatDistanceToNow(new Date(lastRefresh), { addSuffix: true })
    } catch {
      return 'Recently'
    }
  }

  const navLinkClass = (active) =>
    `flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
      active
        ? 'bg-ink-950 text-white'
        : 'text-ink-600 hover:text-ink-950 hover:bg-ink-100/80'
    }`

  const toggleBookmarks = () => {
    setFilter(filter === 'bookmarks' ? 'all' : 'bookmarks')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100/70 bg-white/75 backdrop-blur-xl">
      <div className="page-shell">
        <div className="flex items-center justify-between gap-3 h-16 sm:h-[4.25rem]">
          <Link to="/" className="flex items-center gap-2.5 min-w-0 group" onClick={() => setFilter('all')}>
            <div className="w-9 h-9 shrink-0 bg-ink-950 rounded-xl flex items-center justify-center shadow-soft group-hover:bg-accent-700 transition-colors">
              <span className="text-white font-display font-bold text-base tracking-tight">20</span>
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-semibold text-ink-950 leading-tight truncate">
                Times of <span className="italic text-accent-700">{appName}</span>
              </h1>
              <p className="hidden sm:block text-[11px] uppercase tracking-[0.14em] text-ink-400 font-medium">
                Top 20 · Ad-free
              </p>
            </div>
          </Link>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-1.5">
            <span className="text-xs text-ink-400 mr-2 hidden lg:inline whitespace-nowrap">
              Updated {formatLastRefresh()}
            </span>

            <button
              onClick={() => refreshNews()}
              disabled={loading}
              className="btn-icon"
              title="Refresh news"
              aria-label="Refresh news"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={toggleBookmarks}
              className={`btn-icon relative ${filter === 'bookmarks' ? 'bg-accent-50 text-accent-700' : ''}`}
              title={filter === 'bookmarks' ? 'Show all stories' : 'Show bookmarks'}
              aria-label="Toggle bookmarks"
              aria-pressed={filter === 'bookmarks'}
            >
              <Bookmark size={18} className={filter === 'bookmarks' ? 'fill-current' : ''} />
              {bookmarkCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-accent-600 text-white text-[10px] font-semibold flex items-center justify-center">
                  {bookmarkCount}
                </span>
              )}
            </button>

            <nav className="flex items-center gap-1 ml-1 pl-2 border-l border-ink-100">
              <Link to="/" className={navLinkClass(location.pathname === '/' && filter === 'all')}>
                <Home size={16} />
                <span>Home</span>
              </Link>
              <Link to="/admin" className={navLinkClass(location.pathname === '/admin')}>
                <Settings size={16} />
                <span>Customize</span>
              </Link>
            </nav>
          </div>

          {/* Mobile controls */}
          <div className="flex md:hidden items-center gap-1">
            <button
              onClick={() => refreshNews()}
              disabled={loading}
              className="btn-icon"
              aria-label="Refresh news"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="btn-icon"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile panel */}
        {mobileOpen && (
          <div className="md:hidden pb-4 animate-slide-down">
            <div className="rounded-2xl border border-ink-100 bg-white/90 p-2 shadow-soft space-y-1">
              <p className="px-3 py-1.5 text-xs text-ink-400">Updated {formatLastRefresh()}</p>
              <button
                onClick={() => {
                  toggleBookmarks()
                  setMobileOpen(false)
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${
                  filter === 'bookmarks' ? 'bg-accent-50 text-accent-800' : 'text-ink-700 hover:bg-ink-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Bookmark size={16} className={filter === 'bookmarks' ? 'fill-current' : ''} />
                  Bookmarks
                </span>
                <span className="text-xs text-ink-400">{bookmarkCount}</span>
              </button>
              <Link
                to="/"
                onClick={() => setFilter('all')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium ${
                  location.pathname === '/' && filter === 'all'
                    ? 'bg-ink-950 text-white'
                    : 'text-ink-700 hover:bg-ink-50'
                }`}
              >
                <Home size={16} />
                Home
              </Link>
              <Link
                to="/admin"
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium ${
                  location.pathname === '/admin'
                    ? 'bg-ink-950 text-white'
                    : 'text-ink-700 hover:bg-ink-50'
                }`}
              >
                <Settings size={16} />
                Customize
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

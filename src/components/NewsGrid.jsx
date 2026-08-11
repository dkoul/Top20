import React, { useMemo, useState, useEffect } from 'react'
import { AlertCircle, RefreshCw, Bookmark } from 'lucide-react'
import { useNews } from '../contexts/NewsContext'
import { StorageService } from '../services/storageService'
import NewsCard from './NewsCard'
import LoadingCard from './LoadingCard'

export default function NewsGrid() {
  const { articles, loading, error, refreshNews, filter, setFilter } = useNews()
  const [bookmarkIds, setBookmarkIds] = useState(() => StorageService.getBookmarks())

  useEffect(() => {
    const sync = (e) => {
      setBookmarkIds(e.detail?.bookmarks ?? StorageService.getBookmarks())
    }
    window.addEventListener(StorageService.BOOKMARKS_EVENT, sync)
    return () => window.removeEventListener(StorageService.BOOKMARKS_EVENT, sync)
  }, [])

  const visibleArticles = useMemo(() => {
    if (filter !== 'bookmarks') return articles
    const bookmarks = new Set(bookmarkIds)
    return articles.filter((a) => bookmarks.has(a.id))
  }, [articles, filter, bookmarkIds])

  if (error && articles.length === 0) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center animate-fade-in">
        <div className="text-center max-w-md px-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={28} />
          </div>
          <h3 className="font-display text-xl font-semibold text-ink-950 mb-2">
            Couldn&apos;t load news
          </h3>
          <p className="text-ink-500 mb-6 text-sm leading-relaxed">
            {error}
          </p>
          <button onClick={() => refreshNews()} className="btn-primary">
            Try again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-accent-700 font-semibold mb-1.5">
            {filter === 'bookmarks' ? 'Saved for later' : 'Your briefing'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink-950 tracking-tight">
            {filter === 'bookmarks' ? 'Bookmarks' : 'Top 20 stories'}
          </h2>
          <p className="text-ink-500 mt-1 text-sm sm:text-base">
            {loading
              ? 'Gathering the latest…'
              : filter === 'bookmarks'
                ? `${visibleArticles.length} saved ${visibleArticles.length === 1 ? 'story' : 'stories'}`
                : `${articles.length} stories from your sources`}
          </p>
        </div>

        {filter === 'bookmarks' && (
          <button onClick={() => setFilter('all')} className="btn-secondary self-start sm:self-auto">
            Back to all
          </button>
        )}
      </div>

      {error && articles.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <p>
            Some sources failed this refresh. Showing what we have.{' '}
            <button onClick={() => refreshNews()} className="underline underline-offset-2 font-medium">
              Retry
            </button>
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {loading ? (
          Array.from({ length: 20 }).map((_, index) => (
            <LoadingCard key={index} index={index} />
          ))
        ) : (
          visibleArticles.map((article, index) => (
            <NewsCard 
              key={article.id} 
              article={article} 
              index={index}
            />
          ))
        )}
      </div>

      {!loading && visibleArticles.length === 0 && (
        <div className="text-center py-16 px-4 animate-fade-in">
          <div className="w-14 h-14 rounded-2xl bg-ink-100 text-ink-400 flex items-center justify-center mx-auto mb-4">
            {filter === 'bookmarks' ? <Bookmark size={26} /> : <RefreshCw size={26} />}
          </div>
          <h3 className="font-display text-xl font-semibold text-ink-950 mb-2">
            {filter === 'bookmarks' ? 'No bookmarks yet' : 'No news available'}
          </h3>
          <p className="text-ink-500 mb-6 text-sm max-w-sm mx-auto">
            {filter === 'bookmarks'
              ? 'Tap the bookmark icon on any story to save it here.'
              : 'Unable to load news from configured sources. Try refreshing or check Customize.'}
          </p>
          {filter === 'bookmarks' ? (
            <button onClick={() => setFilter('all')} className="btn-primary">
              Browse stories
            </button>
          ) : (
            <button onClick={() => refreshNews()} className="btn-primary">
              Refresh news
            </button>
          )}
        </div>
      )}

      {!loading && articles.length > 0 && articles.length < 5 && filter === 'all' && (
        <p className="text-center text-sm text-ink-400">
          Limited articles available — some sources may be offline.{' '}
          <button onClick={() => refreshNews()} className="text-accent-700 underline underline-offset-2">
            Refresh
          </button>
        </p>
      )}
    </div>
  )
}

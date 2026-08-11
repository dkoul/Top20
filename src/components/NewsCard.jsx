import React, { useState, useEffect } from 'react'
import { ExternalLink, Clock, Eye, Bookmark } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useNews } from '../contexts/NewsContext'
import { StorageService } from '../services/storageService'

export default function NewsCard({ article, index }) {
  const { handleArticleClick } = useNews()
  const [imageError, setImageError] = useState(false)
  const [isBookmarked, setIsBookmarked] = useState(() => StorageService.isBookmarked(article.id))
  const [clickCount, setClickCount] = useState(() => StorageService.getClickCount(article.id))
  
  const isTopPosition = index === 0

  useEffect(() => {
    setIsBookmarked(StorageService.isBookmarked(article.id))
    setClickCount(StorageService.getClickCount(article.id))
    setImageError(false)
  }, [article.id])

  useEffect(() => {
    const onBookmarks = (e) => {
      if (e.detail?.articleId === article.id) {
        setIsBookmarked(e.detail.isBookmarked)
      } else if (!e.detail?.articleId) {
        setIsBookmarked(StorageService.isBookmarked(article.id))
      }
    }
    window.addEventListener(StorageService.BOOKMARKS_EVENT, onBookmarks)
    return () => window.removeEventListener(StorageService.BOOKMARKS_EVENT, onBookmarks)
  }, [article.id])
  
  const handleClick = (e) => {
    e.preventDefault()
    handleArticleClick(article.id)
    setClickCount(StorageService.getClickCount(article.id))
    window.open(article.link, '_blank', 'noopener,noreferrer')
  }

  const handleBookmark = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const next = StorageService.toggleBookmark(article.id)
    setIsBookmarked(next)
  }

  const getCategoryColor = (category) => {
    const colors = {
      politics: 'bg-rose-50 text-rose-700',
      sports: 'bg-sky-50 text-sky-700',
      entertainment: 'bg-violet-50 text-violet-700',
      technology: 'bg-accent-50 text-accent-800',
      business: 'bg-amber-50 text-amber-800',
      health: 'bg-pink-50 text-pink-700',
      science: 'bg-indigo-50 text-indigo-700',
      general: 'bg-ink-100 text-ink-600'
    }
    return colors[category] || colors.general
  }

  const pubLabel = (() => {
    try {
      return formatDistanceToNow(article.pubDate, { addSuffix: true })
    } catch {
      return 'Recently'
    }
  })()

  return (
    <article 
      className={`card cursor-pointer group flex flex-col h-full animate-slide-up ${
        isTopPosition ? 'ring-2 ring-accent-400/50' : ''
      } ${clickCount > 0 ? 'bg-accent-50/40' : ''} ${isBookmarked ? 'ring-1 ring-amber-300/70' : ''}`}
      style={{ animationDelay: `${Math.min(index, 11) * 40}ms` }}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleClick(e)
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={`Open article: ${article.title}`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {isTopPosition && (
            <span className="bg-ink-950 text-white px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide">
              #1
            </span>
          )}
          {clickCount > 0 && (
            <span className="flex items-center gap-1 text-[11px] text-ink-400">
              <Eye size={12} />
              <span>{clickCount}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleBookmark}
            className="p-1.5 rounded-lg hover:bg-ink-100 transition-colors"
            title={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
            aria-pressed={isBookmarked}
          >
            <Bookmark 
              size={15} 
              className={isBookmarked ? 'text-amber-500 fill-amber-500' : 'text-ink-300 group-hover:text-ink-500'} 
            />
          </button>
          <ExternalLink 
            size={14} 
            className="text-ink-300 group-hover:text-accent-600 transition-colors mr-0.5" 
            aria-hidden="true"
          />
        </div>
      </div>

      {article.imageUrl && !imageError ? (
        <div className="mb-3 -mx-1 rounded-xl overflow-hidden aspect-[16/9] bg-ink-100">
          <img 
            src={article.imageUrl} 
            alt=""
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            onError={() => setImageError(true)}
            loading="lazy"
          />
        </div>
      ) : (
        <div className="mb-3 -mx-1 rounded-xl overflow-hidden aspect-[16/9] bg-gradient-to-br from-ink-100 to-ink-50 flex items-end p-3">
          <span className="font-display text-2xl text-ink-200/80 leading-none select-none">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>
      )}

      <h3 className="font-display text-[1.05rem] font-semibold leading-snug text-ink-950 mb-2 line-clamp-2 group-hover:text-accent-800 transition-colors">
        {article.title}
      </h3>

      {article.description && (
        <p className="text-sm text-ink-500 mb-3 line-clamp-3 flex-1">
          {article.description}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5 mb-3">
        {article.category && (
          <span className={`tag ${getCategoryColor(article.category)}`}>
            {article.category}
          </span>
        )}
        {article.locations && article.locations.slice(0, 2).map((location, idx) => (
          <span key={idx} className="tag tag-location">
            {location}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-3 border-t border-ink-100 flex items-center justify-between gap-2 text-xs text-ink-400">
        <span className="font-medium text-ink-600 truncate">{article.source}</span>
        <span className="flex items-center gap-1 shrink-0">
          <Clock size={12} />
          <span>{pubLabel}</span>
        </span>
      </div>
    </article>
  )
}

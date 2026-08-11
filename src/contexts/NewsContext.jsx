import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react'
import { NewsService } from '../services/newsService'
import { TaggingService } from '../services/taggingService'
import { StorageService } from '../services/storageService'

const NewsContext = createContext()

const NEWS_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_ARTICLES: 'SET_ARTICLES',
  SET_ERROR: 'SET_ERROR',
  RECORD_CLICK: 'RECORD_CLICK',
  UPDATE_SOURCES: 'UPDATE_SOURCES',
  SET_LAST_REFRESH: 'SET_LAST_REFRESH',
  SET_FILTER: 'SET_FILTER'
}

const initialState = {
  articles: [],
  loading: false,
  error: null,
  lastRefresh: null,
  sources: [],
  filter: 'all' // 'all' | 'bookmarks'
}

function newsReducer(state, action) {
  switch (action.type) {
    case NEWS_ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload, error: action.payload ? null : state.error }
    
    case NEWS_ACTIONS.SET_ARTICLES:
      return { 
        ...state, 
        articles: action.payload,
        loading: false,
        error: null
      }
    
    case NEWS_ACTIONS.SET_ERROR:
      return { 
        ...state, 
        error: action.payload,
        loading: false
      }
    
    case NEWS_ACTIONS.RECORD_CLICK: {
      const reorderedArticles = StorageService.reorderArticles(state.articles)
      return { 
        ...state, 
        articles: reorderedArticles
      }
    }
    
    case NEWS_ACTIONS.UPDATE_SOURCES:
      return { 
        ...state, 
        sources: action.payload
      }
    
    case NEWS_ACTIONS.SET_LAST_REFRESH:
      return { 
        ...state, 
        lastRefresh: action.payload
      }

    case NEWS_ACTIONS.SET_FILTER:
      return {
        ...state,
        filter: action.payload
      }
    
    default:
      return state
  }
}

export function NewsProvider({ children }) {
  const [state, dispatch] = useReducer(newsReducer, initialState)
  const newsService = useRef(new NewsService()).current
  const taggingService = useRef(new TaggingService()).current
  const hasLoadedRef = useRef(false)

  const loadArticles = async (forceRefresh = false) => {
    // Always fetch on first mount — articles are not cached in localStorage.
    // After that, respect the refresh interval unless forceRefresh is set.
    if (hasLoadedRef.current && !forceRefresh && !StorageService.shouldRefresh()) {
      return
    }

    dispatch({ type: NEWS_ACTIONS.SET_LOADING, payload: true })
    
    try {
      const rawArticles = await newsService.aggregateNews()
      const taggedArticles = taggingService.tagArticles(rawArticles)
      const orderedArticles = StorageService.reorderArticles(taggedArticles)
      
      hasLoadedRef.current = true
      dispatch({ type: NEWS_ACTIONS.SET_ARTICLES, payload: orderedArticles })
      
      const now = new Date().toISOString()
      StorageService.setLastRefresh(now)
      dispatch({ type: NEWS_ACTIONS.SET_LAST_REFRESH, payload: now })
      
    } catch (error) {
      console.error('Error loading articles:', error)
      dispatch({ type: NEWS_ACTIONS.SET_ERROR, payload: error.message })
    }
  }

  const handleArticleClick = (articleId) => {
    StorageService.recordClick(articleId)
    dispatch({ type: NEWS_ACTIONS.RECORD_CLICK, payload: articleId })
  }

  const updateSources = (sources) => {
    newsService.saveSources(sources)
    dispatch({ type: NEWS_ACTIONS.UPDATE_SOURCES, payload: sources })
  }

  const getSources = () => {
    return newsService.getSources()
  }

  const setFilter = (filter) => {
    dispatch({ type: NEWS_ACTIONS.SET_FILTER, payload: filter })
  }

  useEffect(() => {
    const sources = newsService.getSources()
    dispatch({ type: NEWS_ACTIONS.UPDATE_SOURCES, payload: sources })
    
    const lastRefresh = StorageService.getLastRefresh()
    dispatch({ type: NEWS_ACTIONS.SET_LAST_REFRESH, payload: lastRefresh })
    
    loadArticles(true)

    // Auto-refresh every 30 minutes while the tab is open
    const interval = setInterval(() => {
      if (StorageService.shouldRefresh()) {
        loadArticles(true)
      }
    }, 60 * 1000)

    return () => clearInterval(interval)
  }, [])

  const value = {
    ...state,
    loadArticles,
    handleArticleClick,
    updateSources,
    getSources,
    setFilter,
    refreshNews: () => loadArticles(true)
  }

  return (
    <NewsContext.Provider value={value}>
      {children}
    </NewsContext.Provider>
  )
}

export function useNews() {
  const context = useContext(NewsContext)
  if (!context) {
    throw new Error('useNews must be used within a NewsProvider')
  }
  return context
}

import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { NewsProvider } from './contexts/NewsContext'
import Header from './components/Header'
import NewsGrid from './components/NewsGrid'
import AdminPanel from './components/AdminPanel'

function App() {
  return (
    <NewsProvider>
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 page-shell py-6 sm:py-8 lg:py-10">
          <Routes>
            <Route path="/" element={<NewsGrid />} />
            <Route path="/admin" element={<AdminPanel />} />
          </Routes>
        </main>
        <footer className="page-shell py-6 border-t border-ink-100/60">
          <p className="text-center text-xs text-ink-400">
            Ad-free · Local-only · Top 20 stories
          </p>
        </footer>
      </div>
    </NewsProvider>
  )
}

export default App

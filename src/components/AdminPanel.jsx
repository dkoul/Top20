import React, { useState, useEffect } from 'react'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Download, 
  Upload, 
  RotateCcw, 
  Save,
  X,
  AlertTriangle,
  CheckCircle
} from 'lucide-react'
import { useNews } from '../contexts/NewsContext'
import { StorageService } from '../services/storageService'

export default function AdminPanel() {
  const { getSources, updateSources } = useNews()
  const [sources, setSources] = useState([])
  const [editingSource, setEditingSource] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [showImportExport, setShowImportExport] = useState(false)
  const [notification, setNotification] = useState(null)
  const [appName, setAppName] = useState('')

  useEffect(() => {
    setSources(getSources())
    setAppName(StorageService.getAppName())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), 3000)
  }

  const handleSaveSources = () => {
    updateSources(sources)
    showNotification('Sources saved successfully!')
  }

  const handleSaveAppName = () => {
    StorageService.setAppName(appName)
    setAppName(StorageService.getAppName())
    showNotification('Name updated!')
  }

  const handleAddSource = (source) => {
    const newSource = {
      id: Date.now().toString(),
      enabled: true,
      ...source
    }
    setSources([...sources, newSource])
    setShowAddForm(false)
    showNotification('Source added!')
  }

  const handleUpdateSource = (updatedSource) => {
    setSources(sources.map(source => 
      source.id === updatedSource.id ? updatedSource : source
    ))
    setEditingSource(null)
    showNotification('Source updated!')
  }

  const handleDeleteSource = (sourceId) => {
    if (window.confirm('Are you sure you want to delete this source?')) {
      setSources(sources.filter(source => source.id !== sourceId))
      showNotification('Source deleted!')
    }
  }

  const handleToggleSource = (sourceId) => {
    setSources(sources.map(source => 
      source.id === sourceId ? { ...source, enabled: !source.enabled } : source
    ))
  }

  const handleExport = () => {
    const data = {
      sources,
      storageData: StorageService.exportData(),
      exportDate: new Date().toISOString()
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `top20-config-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    showNotification('Configuration exported!')
  }

  const handleImport = (event) => {
    const file = event.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result)
        if (data.sources) {
          setSources(data.sources)
        }
        if (data.storageData) {
          StorageService.importData(data.storageData)
          setAppName(StorageService.getAppName())
        }
        showNotification('Configuration imported!')
      } catch {
        showNotification('Error importing configuration', 'error')
      }
    }
    reader.readAsText(file)
    event.target.value = ''
  }

  const handleResetAll = () => {
    if (window.confirm('Are you sure you want to reset all data? This cannot be undone.')) {
      StorageService.clearAll()
      setSources(getSources())
      setAppName(StorageService.getAppName())
      showNotification('All data reset!')
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8 max-w-3xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-accent-700 font-semibold mb-1.5">
            Preferences
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink-950">Customize</h2>
          <p className="text-ink-500 mt-1 text-sm">Personalize your news experience</p>
        </div>
        <button
          onClick={handleSaveSources}
          className="btn-primary self-start sm:self-auto"
        >
          <Save size={16} />
          <span>Save changes</span>
        </button>
      </div>

      {notification && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-sm animate-slide-down ${
            notification.type === 'success'
              ? 'bg-accent-50 text-accent-900 border border-accent-100'
              : 'bg-rose-50 text-rose-800 border border-rose-100'
          }`}
          role="status"
        >
          {notification.type === 'success' ? (
            <CheckCircle size={16} className="shrink-0" />
          ) : (
            <AlertTriangle size={16} className="shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      <section className="rounded-2xl border border-ink-100 bg-white/90 p-4 sm:p-5 shadow-soft">
        <h3 className="font-display text-lg font-semibold text-ink-950 mb-3">Your name</h3>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1">
            <label htmlFor="app-name" className="block text-sm font-medium text-ink-600 mb-1.5">
              Display name
            </label>
            <input
              id="app-name"
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="Enter your name"
              className="input-field"
            />
            <p className="text-xs text-ink-400 mt-1.5">
              Header shows “Times of {appName || 'You'}”
            </p>
          </div>
          <button onClick={handleSaveAppName} className="btn-secondary shrink-0">
            Save name
          </button>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 sm:gap-3">
        <button
          onClick={() => setShowAddForm(true)}
          className="btn-primary"
        >
          <Plus size={16} />
          <span>Add source</span>
        </button>
        
        <button
          onClick={() => setShowImportExport(!showImportExport)}
          className="btn-secondary"
        >
          <Download size={16} />
          <span>Import / Export</span>
        </button>
        
        <button
          onClick={handleResetAll}
          className="inline-flex items-center justify-center gap-2 bg-rose-50 text-rose-700 px-4 py-2.5 rounded-xl text-sm font-medium border border-rose-100 hover:bg-rose-100 transition-colors"
        >
          <RotateCcw size={16} />
          <span>Reset all</span>
        </button>
      </div>

      {showImportExport && (
        <div className="rounded-2xl border border-ink-100 bg-white/90 p-4 shadow-soft animate-slide-down">
          <h3 className="font-semibold text-ink-900 mb-3 text-sm">Backup & restore</h3>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleExport} className="btn-secondary">
              <Download size={16} />
              <span>Export config</span>
            </button>
            
            <label className="btn-secondary cursor-pointer">
              <Upload size={16} />
              <span>Import config</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-ink-100 bg-white/90 shadow-soft overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-ink-100">
          <h3 className="font-display text-lg font-semibold text-ink-950">News sources</h3>
          <p className="text-sm text-ink-500">{sources.length} configured</p>
        </div>
        
        <ul className="divide-y divide-ink-100">
          {sources.map((source) => (
            <li key={source.id} className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
              <div className="flex items-start gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked={source.enabled}
                  onChange={() => handleToggleSource(source.id)}
                  className="mt-1 h-4 w-4 text-accent-600 focus:ring-accent-500 border-ink-300 rounded"
                  aria-label={`Enable ${source.name}`}
                />
                <div className="min-w-0">
                  <h4 className="font-medium text-ink-950 truncate">{source.name}</h4>
                  <p className="text-sm text-ink-400 break-all">{source.url}</p>
                  <span className={`inline-block mt-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium uppercase tracking-wide ${
                    source.type === 'rss' ? 'bg-sky-50 text-sky-700' : 'bg-accent-50 text-accent-800'
                  }`}>
                    {source.type}
                  </span>
                </div>
              </div>
              
              <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                <button
                  onClick={() => setEditingSource(source)}
                  className="btn-icon"
                  aria-label={`Edit ${source.name}`}
                >
                  <Edit size={16} />
                </button>
                <button
                  onClick={() => handleDeleteSource(source.id)}
                  className="btn-icon hover:text-rose-600"
                  aria-label={`Delete ${source.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
          {sources.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-ink-400">
              No sources yet. Add one to get started.
            </li>
          )}
        </ul>
      </section>

      {showAddForm && (
        <SourceForm
          onSubmit={handleAddSource}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      {editingSource && (
        <SourceForm
          source={editingSource}
          onSubmit={handleUpdateSource}
          onCancel={() => setEditingSource(null)}
        />
      )}
    </div>
  )
}

function SourceForm({ source, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    name: source?.name || '',
    url: source?.url || '',
    type: source?.type || 'rss',
    enabled: source?.enabled ?? true
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.url.trim()) return
    
    onSubmit({
      ...source,
      ...formData
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm"
        onClick={onCancel}
        aria-label="Close dialog"
      />
      <div className="relative w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-ink-100 bg-white p-5 shadow-lift animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-semibold text-ink-950">
            {source ? 'Edit source' : 'Add source'}
          </h3>
          <button onClick={onCancel} className="btn-icon" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="source-name" className="block text-sm font-medium text-ink-600 mb-1.5">
              Name
            </label>
            <input
              id="source-name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input-field"
              placeholder="e.g., BBC World News"
              required
            />
          </div>
          
          <div>
            <label htmlFor="source-url" className="block text-sm font-medium text-ink-600 mb-1.5">
              URL
            </label>
            <input
              id="source-url"
              type="url"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              className="input-field"
              placeholder="https://www.google.com/alerts/feeds/… or RSS URL"
              required
            />
            <p className="text-xs text-ink-400 mt-1.5">
              RSS 2.0 and Atom (including Google Alerts) are supported.
            </p>
          </div>
          
          <div>
            <label htmlFor="source-type" className="block text-sm font-medium text-ink-600 mb-1.5">
              Type
            </label>
            <select
              id="source-type"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="input-field"
            >
              <option value="rss">RSS / Atom feed</option>
              <option value="json">JSON API</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="enabled"
              checked={formData.enabled}
              onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
              className="h-4 w-4 text-accent-600 focus:ring-accent-500 border-ink-300 rounded"
            />
            <label htmlFor="enabled" className="text-sm text-ink-700">
              Enable this source
            </label>
          </div>
          
          <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <button type="button" onClick={onCancel} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1">
              {source ? 'Update' : 'Add'} source
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

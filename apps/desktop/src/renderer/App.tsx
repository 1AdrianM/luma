import { useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Sidebar } from './components/Sidebar'
import { SearchBar } from './components/SearchBar'
import { StatusBar } from './components/StatusBar'
import { InspectorPanel } from './components/InspectorPanel'
import { ContextMenu } from './components/ContextMenu'
import { Onboarding } from './views/Onboarding'
import { Dashboard } from './views/Dashboard'
import { Library } from './views/Library'
import { Duplicates } from './views/Duplicates'
import { Results } from './views/Results'
import type { HistoryEntry, ViewMode, ContextMenuState, Stats, Metadata } from './types'

const EMPTY_STATS: Stats = { totalImages: 0, totalFolders: 0, lastScan: 'Never' }

export default function App() {
  const [health, setHealth] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [indexing, setIndexing] = useState(false)
  const [searching, setSearching] = useState(false)
  const [discoveredFiles, setDiscoveredFiles] = useState<Metadata[]>([])
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFile, setSelectedFile] = useState<Metadata | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [stats, setStats] = useState<Stats>(EMPTY_STATS)
  const [view, setView] = useState<ViewMode>('dashboard')
  const [sources, setSources] = useState<any[]>([])
  const [duplicateGroups, setDuplicateGroups] = useState<any[]>([])
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)

  useEffect(() => {
    const fetchData = () => {
      fetch('http://localhost:8080/api/health')
        .then(res => res.json())
        .then(data => { setHealth(data); setLoading(false); })
        .catch(() => { setHealth({ status: 'DOWN' }); setLoading(false); })

      fetch('http://localhost:8080/api/stats')
        .then(res => res.json())
        .then(data => setStats(data))
        .catch(() => {})

      fetch('http://localhost:8080/api/library/sources')
        .then(res => res.json())
        .then(data => setSources(data))
        .catch(() => {})
    }
    fetchData()
    const interval = setInterval(fetchData, 5000)

    const closeClickListener = () => setContextMenu(null)
    const closeKeyListener = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        document.querySelector<HTMLInputElement>('input[type="text"]')?.focus()
      }
    }
    window.addEventListener('keydown', closeKeyListener)
    window.addEventListener('click', closeClickListener)
    return () => {
      clearInterval(interval)
      window.removeEventListener('keydown', closeKeyListener)
      window.removeEventListener('click', closeClickListener)
    }
  }, [])

  const handleSelectFolder = async () => {
    try {
      const path = await window.electronAPI.selectFolder()
      if (path) {
        setSelectedPath(path)
        await handleStartIndexing(path)
      }
    } catch (e) {}
  }

  const handleSearch = async (e?: React.FormEvent, queryOverride?: string) => {
    if (e) e.preventDefault()
    const query = queryOverride || searchQuery
    if (!query.trim()) return
    setSearching(true)
    setView('search')
    setDiscoveredFiles([])
    setSelectedFile(null)
    try {
      const response = await fetch(`http://localhost:8080/api/search?query=${encodeURIComponent(query)}`)
      const data = await response.json()
      setDiscoveredFiles(data)
      const avgScore = data.length > 0 ? data.reduce((acc: number, cur: Metadata) => acc + (cur.confidence || 0.9), 0) / data.length : 0
      setHistory(prev => [{ id: Date.now(), query, score: avgScore, time: 'Just now' }, ...prev.filter(h => h.query !== query)].slice(0, 10))
    } catch (error) {} finally {
      setSearching(false)
    }
  }

  const handleStartIndexing = async (pathArg?: string) => {
    const path = pathArg ?? selectedPath
    if (!path) return
    setIndexing(true)
    setView('search')
    setDiscoveredFiles([])
    try {
      const response = await fetch('http://localhost:8080/api/index/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
      })
      if (!response.body) return
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        const lines = decoder.decode(value, { stream: true }).split('\n')
        lines.forEach(line => {
          if (line.startsWith('data:')) {
            try {
              const metadata = JSON.parse(line.replace('data:', '').trim())
              setDiscoveredFiles(prev => [metadata, ...prev].slice(0, 500))
            } catch (e) {}
          }
        })
      }
    } catch (error) {} finally {
      setIndexing(false)
    }
  }

  const loadLibrary = () => {
    setView('library')
    setDiscoveredFiles([])
    fetch('http://localhost:8080/api/library/assets').then(res => res.json()).then(data => setDiscoveredFiles(data))
  }

  const findDuplicates = () => {
    setView('duplicates')
    setSearching(true)
    fetch('http://localhost:8080/api/duplicates')
      .then(res => res.json())
      .then(data => { setDuplicateGroups(data); setSearching(false); })
      .catch(() => setSearching(false))
  }

  const openContextMenu = (e: React.MouseEvent, file: Metadata) => {
    e.preventDefault()
    setContextMenu({ file, x: e.clientX, y: e.clientY })
  }

  const isHome = !selectedPath && stats.totalImages === 0 && history.length === 0 && view === 'dashboard'

  return (
    <div className="flex h-screen bg-[var(--bg0)] text-[var(--text1)] overflow-hidden font-sans">
      <Sidebar
        view={view}
        onDashboard={() => setView('dashboard')}
        onLibrary={loadLibrary}
        onDuplicates={findDuplicates}
        onPickFolder={handleSelectFolder}
        stats={stats}
        healthUp={health?.status === 'UP'}
      />

      <main className="flex-1 flex flex-col min-w-0 bg-[var(--bg2)] relative">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onSubmit={handleSearch}
          searching={searching}
        />

        <section className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--bg0)]">
          <AnimatePresence mode="wait">
            {isHome ? (
              <Onboarding onSelectFolder={handleSelectFolder} />
            ) : view === 'dashboard' ? (
              <Dashboard history={history} stats={stats} onRerun={(q) => { setSearchQuery(q); handleSearch(undefined, q); }} />
            ) : view === 'duplicates' ? (
              <Duplicates groups={duplicateGroups} loading={searching} onReveal={window.electronAPI.showInFolder} onRefresh={findDuplicates} />
            ) : view === 'library' ? (
              <Library
                sources={sources}
                assets={discoveredFiles}
                selectedFile={selectedFile}
                onSelect={setSelectedFile}
                onOpen={window.electronAPI.openFile}
                onContextMenu={openContextMenu}
              />
            ) : (
              <Results
                files={discoveredFiles}
                selectedFile={selectedFile}
                indexing={indexing}
                searching={searching}
                onSelect={setSelectedFile}
                onOpen={window.electronAPI.openFile}
                onContextMenu={openContextMenu}
              />
            )}
          </AnimatePresence>
        </section>

        <StatusBar totalImages={stats.totalImages} />

        <AnimatePresence>
          {selectedFile && (
            <InspectorPanel
              file={selectedFile}
              onClose={() => setSelectedFile(null)}
              onOpen={window.electronAPI.openFile}
              onReveal={window.electronAPI.showInFolder}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {contextMenu && (
            <ContextMenu
              state={contextMenu}
              onClose={() => setContextMenu(null)}
              onOpen={window.electronAPI.openFile}
              onReveal={window.electronAPI.showInFolder}
              onInspect={setSelectedFile}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
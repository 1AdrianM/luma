import { useState, useEffect, useRef } from 'react'
import { Search, Folder, Settings, Image as ImageIcon, Loader2, Play, Info, ExternalLink, X, Clock, Database, History, LayoutDashboard, ChevronRight, Trash2, ShieldAlert, Copy } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<string | null>;
      openFile: (path: string) => Promise<void>;
      showInFolder: (path: string) => Promise<void>;
      getAppVersion: () => string;
    }
  }
}

interface HistoryEntry {
    id: number;
    query: string;
    score: number;
    time: string;
}

type ViewMode = 'dashboard' | 'library' | 'search' | 'duplicates';

interface ContextMenuState { file: any; x: number; y: number; }

export default function App() {
  const [health, setHealth] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [indexing, setIndexing] = useState(false)
  const [searching, setSearching] = useState(false)
  const [discoveredFiles, setDiscoveredFiles] = useState<any[]>([])
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFile, setSelectedFile] = useState<any>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [stats, setStats] = useState({ totalImages: 0, totalFolders: 0, lastScan: 'Never' })
  const [view, setView] = useState<ViewMode>('dashboard')
  const [sources, setSources] = useState<any[]>([])
  const [duplicateGroups, setDuplicateGroups] = useState<any[]>([])
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const fetchData = () => {
      fetch('http://localhost:8080/api/health')
        .then(res => res.json())
        .then(data => { setHealth(data); setLoading(false); })
        .catch(() => { setHealth({ status: 'DOWN' }); setLoading(false); })
      
      fetch('http://localhost:8080/api/stats')
            .then(res => res.json())
            .then(data => setStats(data))
            .catch(() => {});

      fetch('http://localhost:8080/api/library/sources')
            .then(res => res.json())
            .then(data => setSources(data))
            .catch(() => {});
    }
    fetchData()
    const interval = setInterval(fetchData, 5000)
    
    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault()
            searchInputRef.current?.focus()
        }
    }
    const closeContextMenu = () => setContextMenu(null)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('click', closeContextMenu)
    return () => {
        clearInterval(interval)
        window.removeEventListener('keydown', handleKeyDown)
        window.removeEventListener('click', closeContextMenu)
    }
  }, [])

  const handleSelectFolder = async () => {
    try {
      const path = await window.electronAPI.selectFolder()
      if (path) setSelectedPath(path)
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
      const avgScore = data.length > 0 ? data.reduce((acc: number, cur: any) => acc + (cur.confidence || 0.9), 0) / data.length : 0;
      setHistory(prev => [{ id: Date.now(), query, score: avgScore, time: "Just now" }, ...prev.filter(h => h.query !== query)].slice(0, 10))
    } catch (error) {} finally {
      setSearching(false)
    }
  }

  const handleStartIndexing = async () => {
    if (!selectedPath) return
    setIndexing(true)
    setView('search')
    setDiscoveredFiles([])
    try {
      const response = await fetch('http://localhost:8080/api/index/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: selectedPath })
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

  const isHome = !selectedPath && stats.totalImages === 0 && history.length === 0 && view === 'dashboard';

  return (
    <div className="flex h-screen bg-[var(--bg0)] text-[var(--text1)] overflow-hidden font-sans">
      <aside className="w-[180px] border-r border-[var(--border0)] flex flex-col bg-[var(--bg1)] z-30 flex-shrink-0">
        <div className="h-11 flex items-center px-4 drag" style={{ WebkitAppRegion: 'drag' } as any}>
            <div className="flex items-center gap-2">
                <LumaIcon />
                <span className="text-[12px] font-semibold tracking-[0.04em] text-[var(--text0)]">Luma</span>
            </div>
        </div>
        <nav className="mt-1 flex flex-col">
            <SidebarItem icon={<LayoutDashboard size={14} />} label="Dashboard" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
            <SidebarItem icon={<ImageIcon size={14} />} label="Library" active={view === 'library'} onClick={loadLibrary} />
            <SidebarItem icon={<ShieldAlert size={14} />} label="Duplicates" active={view === 'duplicates'} onClick={findDuplicates} />
            <div className="py-2.5 px-4 text-[9px] font-medium text-[var(--text3)] uppercase tracking-[0.06em] mt-3 font-mono">Sources</div>
            <SidebarItem icon={<Folder size={14} />} label="Folders" onClick={handleSelectFolder} />
        </nav>
        <div className="mt-auto p-4 border-t border-[var(--border0)] space-y-4">
            <div className="space-y-1.5">
                <div className="text-[9px] font-medium text-[var(--text3)] uppercase tracking-[0.06em] font-mono">Stats</div>
                <div className="space-y-1">
                    <StatRow label="Assets" value={stats.totalImages} />
                    <StatRow label="Folders" value={stats.totalFolders} />
                </div>
            </div>
            <div className="flex items-center gap-2 text-[9px] font-medium uppercase text-[var(--text3)] tracking-[0.06em] font-mono">
                <div className={`w-1.5 h-1.5 rounded-full ${health?.status === 'UP' ? 'bg-[var(--accent)]' : 'bg-red-500'}`} />
                {health?.status === 'UP' ? 'Engine Ready' : 'Offline'}
            </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 bg-[var(--bg2)] relative">
        <header className="h-11 border-b border-[var(--border0)] flex items-center px-4 gap-3 bg-[var(--bg1)] z-20 drag" style={{ WebkitAppRegion: 'drag' } as any}>
            <div className="flex-1 max-w-xl no-drag" style={{ WebkitAppRegion: 'no-drag' } as any}>
                <div className={`flex items-center gap-2 h-7 bg-[var(--bg1)] border rounded px-2 transition-all ${searching ? 'border-[var(--accent)]' : 'border-[var(--border0)]'}`}>
                    <Search className="text-[var(--text3)]" size={13} />
                    <form onSubmit={handleSearch} className="flex-1">
                        <input ref={searchInputRef} type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search workspace..." className="w-full bg-transparent border-none outline-none text-[11px] text-[var(--text0)] select-text cursor-text" />
                    </form>
                    {!searchQuery && <kbd className="font-mono text-[9px] text-[var(--text3)] bg-[var(--bg0)] border border-[var(--border0)] rounded px-1.5 py-0.5 opacity-50">⌘K</kbd>}
                </div>
            </div>
            <div className="ml-auto no-drag flex items-center gap-2 text-[10px] font-mono text-[var(--text3)] opacity-30 tracking-widest uppercase" style={{ WebkitAppRegion: 'no-drag' } as any}>
                Abyss-Engine
                <button className="p-1.5 hover:bg-[var(--bg3)] rounded ml-2 transition-colors"><Settings size={14} /></button>
            </div>
        </header>

        <section className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--bg0)]">
          <AnimatePresence mode="wait">
            {isHome ? (
                <motion.div key="onboarding" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col items-center justify-center p-12 space-y-12">
                    <div className="text-center space-y-2">
                        <h1 className="text-4xl font-black tracking-tighter text-[var(--text0)] uppercase italic font-sans">Memory Retrieval</h1>
                        <p className="text-[var(--text3)] text-[10px] uppercase tracking-[0.4em] font-bold opacity-60 font-mono">Professional Neural Index v0.1</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 w-full max-w-xl">
                        <OnboardingCard step="01" title="Connect Library" desc="Map local folders." onClick={handleSelectFolder} icon={<Database size={16} />} />
                        <OnboardingCard step="02" title="Retrieve" desc="Search using AI context." icon={<Search size={16} />} />
                    </div>
                </motion.div>
            ) : view === 'dashboard' ? (
                <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-10 max-w-6xl">
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-10">
                        <div className="space-y-10">
                            <section>
                                <SectionTitle label="COMMAND HISTORY" />
                                <div className="space-y-0.5 bg-[var(--bg2)] border border-[var(--border0)] rounded overflow-hidden">
                                    {history.length > 0 ? history.map((h, i) => (
                                        <HistoryRow key={h.id} index={i+1} entry={h} onRerun={(q: string) => { setSearchQuery(q); handleSearch(undefined, q); }} />
                                    )) : <p className="text-[11px] font-mono text-[var(--text3)] italic p-4">Terminal history empty.</p>}
                                </div>
                            </section>
                            <section>
                                <SectionTitle label="LIBRARY ACTIVITY" />
                                <div className="space-y-6 bg-[var(--bg2)] border border-[var(--border0)] rounded p-6">
                                    <ActivityStat label="Indexed Assets" value={stats.totalImages} barPct={Math.min((stats.totalImages / 1000) * 100, 100)} />
                                    <ActivityStat label="Connected Sources" value={stats.totalFolders} barPct={100} subtext="Neural Root Active" />
                                </div>
                            </section>
                        </div>
                        <div className="w-[240px] space-y-8">
                            <SectionTitle label="QUERY SYNTAX" />
                            <div className="space-y-4">
                                <TipBox cmd="blue passport photo" desc="Object + Color + Context" />
                                <TipBox cmd="sunset beach with friends" desc="Scene description works best" />
                            </div>
                        </div>
                    </div>
                </motion.div>
            ) : view === 'duplicates' ? (
                <motion.div key="duplicates" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-10 max-w-5xl">
                    <div className="flex items-center justify-between border-b border-[var(--border0)] pb-6">
                        <div>
                            <h2 className="text-2xl font-black text-white tracking-tight uppercase font-mono">Deduplication Engine</h2>
                            <p className="text-[10px] text-[var(--text3)] mt-1 uppercase tracking-[0.2em] font-black opacity-50 font-mono">Groups with &gt;98% neural similarity</p>
                        </div>
                        {searching && <Loader2 size={16} className="animate-spin text-[var(--accent)]" />}
                    </div>
                    <div className="space-y-6">
                        {duplicateGroups.length > 0 ? duplicateGroups.map(group => (
                            <div key={group.originalId} className="bg-[var(--bg1)] border border-[var(--border0)] rounded-lg p-4 space-y-4">
                                <div className="flex justify-between items-center text-[10px] font-mono">
                                    <span className="text-[var(--text3)] uppercase">Potential Duplicate Group</span>
                                    <span className="text-[var(--accent)] font-bold">SIMILARITY: {Math.round(group.similarityScore * 100)}%</span>
                                </div>
                                <div className="flex gap-4 overflow-x-auto pb-2">
                                    {group.duplicates.map((file: any) => (
                                        <div key={file.id} className="w-32 flex-shrink-0 space-y-2">
                                            <div className="aspect-square bg-[var(--bg0)] rounded border border-[var(--border0)] overflow-hidden">
                                                <img src={`http://localhost:8080/api/media/thumbnail?path=${encodeURIComponent(file.thumbnailPath)}`} className="w-full h-full object-cover" />
                                            </div>
                                            <p className="text-[9px] font-mono text-[var(--text3)] truncate">{file.filename}</p>
                                            <button onClick={() => window.electronAPI.showInFolder(file.path)} className="w-full py-1 bg-[var(--bg2)] text-[8px] font-black uppercase text-[var(--accent)] border border-[var(--accent)]/20 rounded">Reveal</button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )) : !searching && <p className="text-[11px] text-[var(--text3)] font-mono italic">No duplicates detected in library.</p>}
                    </div>
                </motion.div>
            ) : view === 'library' ? (
                <motion.div key="library" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-12">
                    <section>
                        <SectionTitle label="CONNECTED SOURCES" />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {sources.map(s => (
                                <div key={s.path} className="p-5 bg-[var(--bg2)] border border-[var(--border0)] rounded-lg hover:border-[var(--accent)]/40 transition-all group">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="w-8 h-8 bg-[var(--accent)]/10 rounded flex items-center justify-center text-[var(--accent)]"><Folder size={16} /></div>
                                        <span className="text-[10px] font-mono text-[var(--text3)] opacity-40 uppercase tracking-tighter">Local Source</span>
                                    </div>
                                    <h3 className="text-[13px] font-bold text-[var(--text0)] mb-1 truncate">{s.name}</h3>
                                    <div className="flex justify-between items-center pt-3 border-t border-[var(--border0)]/50">
                                        <span className="text-[10px] font-black text-[var(--accent)] font-mono">{s.assetCount} ASSETS</span>
                                        <button className="text-[9px] font-black uppercase tracking-widest text-[var(--text3)] group-hover:text-[var(--text1)] flex items-center gap-1 transition-colors">BROWSE <ChevronRight size={10} /></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                    <section>
                        <SectionTitle label="GLOBAL ASSETS" />
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2.5 pb-20">
                            {discoveredFiles.map((file: any) => (
                                <AssetCard key={file.id} file={file} isSelected={selectedFile?.id === file.id} onSelect={() => setSelectedFile(file)} onOpen={() => window.electronAPI.openFile(file.path)} onContextMenu={(e) => { e.preventDefault(); setContextMenu({ file, x: e.clientX, y: e.clientY }); }} />
                            ))}
                        </div>
                    </section>
                </motion.div>
            ) : (
                <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6">
                    <div className="flex items-center justify-between mb-8 px-2">
                        <div className="flex items-center gap-3">
                            <h2 className="text-[10px] font-black text-[var(--text3)] uppercase tracking-[0.4em]">{indexing ? 'Indexing Stream' : 'Retrieval Results'}</h2>
                            <span className="text-[10px] font-bold text-[var(--accent)] bg-[var(--accent)]/5 px-2 py-0.5 rounded border border-[var(--accent)]/10 font-mono">{discoveredFiles.length} ITEMS</span>
                        </div>
                        {searching && !indexing && <div className="text-[10px] font-bold text-blue-400 animate-pulse uppercase font-mono tracking-widest">Neural Inference Active</div>}
                        {indexing && (
                            <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--accent)] uppercase font-mono tracking-widest">
                                <Loader2 size={12} className="animate-spin" />
                                Indexing {discoveredFiles.length} assets
                            </div>
                        )}
                    </div>
                    {indexing && (
                        <div className="h-0.5 w-full bg-[var(--bg0)] rounded-full overflow-hidden mb-6">
                            <motion.div initial={{ width: '0%' }} animate={{ width: `${Math.min(discoveredFiles.length, 100)}%` }} transition={{ duration: 0.4 }} className="h-full bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]" />
                        </div>
                    )}
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-12 gap-2.5 pb-20">
                        {discoveredFiles.map((file: any) => (
                            <AssetCard key={file.id} file={file} isSelected={selectedFile?.id === file.id} onSelect={() => setSelectedFile(file)} onOpen={() => window.electronAPI.openFile(file.path)} onContextMenu={(e) => { e.preventDefault(); setContextMenu({ file, x: e.clientX, y: e.clientY }); }} />
                        ))}
                    </div>
                </motion.div>
            )}
          </AnimatePresence>
        </section>

        <footer className="h-[22px] bg-[#071018] border-t border-[#1a2e42] flex items-center px-4 gap-6 z-30 flex-shrink-0">
            <StatusItem label="QDRANT · LOCAL" />
            <StatusItem label="CLIP · ViT-B/32" />
            <div className="ml-auto flex items-center gap-2">
                <span className="text-[9px] font-mono text-[var(--text-dead)] uppercase tracking-widest">Vectors ·</span>
                <span className="text-[9px] font-mono text-[var(--accent)] font-bold">{stats.totalImages}</span>
            </div>
        </footer>
      </main>

      <AnimatePresence>
        {selectedFile && (
            <motion.aside initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }} className="w-72 border-l border-[var(--border0)] bg-[var(--bg2)] flex flex-col z-40 shadow-2xl">
                <div className="h-11 flex items-center justify-between px-4 border-b border-[var(--border0)] bg-[var(--bg1)]">
                    <span className="text-[10px] font-black text-[var(--text3)] uppercase tracking-widest font-mono">Metadata</span>
                    <button onClick={() => setSelectedFile(null)} className="p-1 hover:bg-[var(--bg3)] rounded text-[var(--text3)] transition-colors"><X size={14} /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                    <div className="aspect-square bg-[var(--bg0)] rounded border border-[var(--border0)] overflow-hidden group relative flex items-center justify-center shadow-inner">
                        {selectedFile.thumbnailPath ? (
                            <img src={`http://localhost:8080/api/media/thumbnail?path=${encodeURIComponent(selectedFile.thumbnailPath)}`} className="w-full h-full object-contain p-2" />
                        ) : <ImageIcon size={32} className="opacity-5" />}
                        <button onClick={() => window.electronAPI.openFile(selectedFile.path)} className="absolute inset-0 bg-[var(--bg0)]/90 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center gap-2 text-[10px] font-bold text-white uppercase tracking-widest font-mono"><ExternalLink size={16} className="text-[var(--accent)]" /> Open Original</button>
                    </div>
                    <div className="space-y-5">
                        <InspectorItem label="Identifier" value={selectedFile.id} mono />
                        <InspectorItem label="Filename" value={selectedFile.filename} />
                        <div className="space-y-1.5">
                            <h4 className="text-[9px] font-medium text-[var(--text3)] uppercase tracking-[0.06em] font-mono">Neural Match</h4>
                            <div className="flex items-center gap-3">
                                <div className="flex-1 h-0.5 bg-[var(--bg0)] rounded-full overflow-hidden border border-[var(--border0)]">
                                    <div className="h-full bg-[var(--accent)]" style={{ width: `${Math.round((selectedFile.confidence || 0.9) * 100)}%` }} />
                                </div>
                                <span className="text-[10px] font-bold text-[var(--text0)] font-mono">{Math.round((selectedFile.confidence || 0.9) * 100)}%</span>
                            </div>
                        </div>
                        <InspectorItem label="Path" value={selectedFile.path} mono bg />
                    </div>
                </div>
                <div className="p-4 border-t border-[var(--border0)] bg-[var(--bg1)] space-y-2">
                    <button onClick={() => window.electronAPI.showInFolder(selectedFile.path)} className="w-full py-1.5 bg-[var(--accent)] text-white text-[10px] font-bold rounded uppercase tracking-widest hover:brightness-110 active:scale-95 font-mono">Reveal in Finder</button>
                </div>
            </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {contextMenu && (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.1 }} style={{ top: contextMenu.y, left: contextMenu.x }} onClick={(e) => e.stopPropagation()} className="fixed z-50 min-w-[160px] py-1 bg-[var(--bg1)] border border-[var(--border0)] rounded-md shadow-2xl origin-top-left">
            <ContextItem label="Open Original" icon={<ExternalLink size={11} />} onClick={() => { window.electronAPI.openFile(contextMenu.file.path); setContextMenu(null); }} />
            <ContextItem label="Reveal in Finder" icon={<Folder size={11} />} onClick={() => { window.electronAPI.showInFolder(contextMenu.file.path); setContextMenu(null); }} />
            <ContextItem label="Copy Path" icon={<Copy size={11} />} onClick={() => { navigator.clipboard.writeText(contextMenu.file.path); setContextMenu(null); }} />
            <div className="border-t border-[var(--border0)] my-1" />
            <ContextItem label="Inspect" icon={<Info size={11} />} onClick={() => { setSelectedFile(contextMenu.file); setContextMenu(null); }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function SidebarItem({ icon, label, active = false, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-2.5 px-3 py-1.5 cursor-default transition-all border-l-2 ${active ? 'bg-[var(--accent)]/10 text-[var(--text0)] border-[var(--accent)]' : 'text-[var(--text2)] border-transparent hover:bg-white/5 hover:text-[var(--text1)]'}`}>
      <div className="opacity-80 flex-shrink-0">{icon}</div>
      <span className="text-[12px] font-medium tracking-tight font-sans">{label}</span>
    </button>
  )
}

function StatRow({ label, value }: any) {
    return (
        <div className="flex justify-between items-baseline text-[10px] font-mono">
            <span className="text-[var(--text3)] uppercase tracking-[0.05em]">{label}</span>
            <span className="text-[var(--text2)] font-bold">{value}</span>
        </div>
    )
}

function SectionTitle({ label }: { label: string }) {
    return (
        <div className="text-[10px] font-medium text-[var(--text3)] uppercase tracking-[0.15em] mb-3 font-mono">{label}</div>
    )
}

function ActivityStat({ label, value, barPct, subtext }: any) {
    return (
        <div className="space-y-1 font-sans">
            <div className="flex justify-between items-baseline">
                <span className="text-[12px] text-[var(--text1)]">{label}</span>
                <span className="text-[17px] font-mono font-medium text-[var(--text0)]">{value}</span>
            </div>
            <div className="h-0.5 w-full bg-[var(--bg0)] rounded-full overflow-hidden mt-1">
                <motion.div initial={{ width: 0 }} animate={{ width: `${barPct}%` }} transition={{ duration: 1 }} className="h-full bg-[var(--accent)]" />
            </div>
            {subtext && <p className="text-[10px] text-[var(--text3)] mt-2 font-mono italic">{subtext}</p>}
        </div>
    )
}

function HistoryRow({ index, entry, onRerun }: any) {
    return (
        <div onClick={() => onRerun(entry.query)} className="grid grid-cols-[18px_1fr_auto_50px] gap-2 py-1.5 border-b border-[var(--border0)] last:border-0 hover:bg-[var(--bg3)] px-4 transition-colors group cursor-default">
            <span className="text-[10px] font-mono text-[var(--text-dead)] text-right">{index}.</span>
            <span className="text-[12px] text-[var(--text1)] group-hover:text-[var(--text0)] truncate font-sans">"{entry.query}"</span>
            <span className="text-[10px] font-mono text-[var(--accent)] opacity-70 group-hover:opacity-100">{entry.score.toFixed(2)}</span>
            <span className="text-[10px] font-mono text-[var(--text-dead)] text-right">{entry.time}</span>
        </div>
    )
}

function TipBox({ cmd, desc }: any) {
    return (
        <div className="border-b border-[var(--border0)] pb-3 last:border-0 group cursor-default">
            <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[var(--accent)] font-mono text-[11px]">&gt;</span>
                <span className="text-[11px] font-mono text-[var(--text1)] group-hover:text-[var(--text0)] transition-colors">"{cmd}"</span>
            </div>
            <p className="text-[10px] text-[var(--text3)] pl-3.5 leading-snug font-sans uppercase tracking-tight">{desc}</p>
        </div>
    )
}

function AssetCard({ file, isSelected, onSelect, onContextMenu, onOpen }: { file: any, isSelected: boolean, onSelect: () => void, onContextMenu: (e: React.MouseEvent) => void, onOpen: () => void }) {
    const [imgError, setImgError] = useState(false);
    const confidence = file.confidence || 0.9;
    const hasThumb = !!file.thumbnailPath && !imgError;
    return (
        <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onSelect} onDoubleClick={onOpen} onContextMenu={onContextMenu} className={`aspect-square bg-[var(--bg1)] rounded-sm border flex flex-col items-center justify-center group relative overflow-hidden transition-all duration-300 cursor-pointer ${isSelected ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/20' : 'border-[var(--border0)] hover:border-[var(--text3)]/50'} ${confidence < 0.65 ? 'opacity-30 grayscale' : 'opacity-100'}`}>
            {hasThumb ? (
            <img src={`http://localhost:8080/api/media/thumbnail?path=${encodeURIComponent(file.thumbnailPath)}`} alt={file.filename} onError={() => setImgError(true)} className="w-full h-full object-cover grayscale-[0.05] group-hover:grayscale-0 transition-all duration-700" />
            ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[var(--bg0)] group-hover:bg-[var(--bg3)] transition-colors">
                <ImageIcon size={20} className="text-[var(--text3)] opacity-50 group-hover:opacity-80" strokeWidth={1.25} />
                <span className="text-[8px] font-mono text-[var(--text-dead)] group-hover:text-[var(--text3)] truncate w-[80%] text-center uppercase tracking-tight px-1">{file.filename || 'Asset'}</span>
            </div>
            )}
            <div className={`absolute left-0 top-0 bottom-0 w-[2px] transition-all ${confidence >= 0.85 ? 'bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]' : 'bg-transparent'}`} />
        </motion.div>
    );
}

function StatusItem({ label }: { label: string }) {
    return (
        <div className="flex items-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-[var(--accent)] opacity-50" />
            <span className="text-[9px] font-mono text-[var(--text3)] tracking-[0.1em]">{label}</span>
        </div>
    )
}

function InspectorItem({ label, value, mono = false, bg = false }: any) {
    return (
        <div className="space-y-1.5 font-sans">
            <h4 className="text-[9px] font-black text-[var(--text3)] uppercase tracking-[0.06em] font-mono">{label}</h4>
            <p className={`text-[11px] leading-relaxed ${mono ? 'font-mono text-[var(--text2)]' : 'font-semibold text-[var(--text1)]'} ${bg ? 'bg-[var(--bg0)] p-2 rounded border border-[var(--border0)]' : ''} break-all`}>{value}</p>
        </div>
    )
}

function ContextItem({ label, icon, onClick }: { label: string, icon: any, onClick: () => void }) {
    return (
        <button onClick={onClick} className="w-full flex items-center gap-2.5 px-3 py-1.5 text-[11px] font-medium text-[var(--text1)] hover:bg-[var(--bg3)] hover:text-[var(--text0)] transition-colors">
            <span className="text-[var(--text3)]">{icon}</span>
            {label}
        </button>
    )
}

function LumaIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2"  y="2"  width="5" height="5" rx="1" fill="var(--accent)" />
      <rect x="9"  y="2"  width="5" height="5" rx="1" fill="var(--accent)" opacity="0.6" />
      <rect x="2"  y="9"  width="5" height="5" rx="1" fill="var(--accent)" opacity="0.6" />
      <rect x="9"  y="9"  width="5" height="5" rx="1" fill="var(--accent)" opacity="0.3" />
    </svg>
  );
}

function OnboardingCard({ step, title, desc, icon, onClick }: any) {
    return (
        <button onClick={onClick} className="flex-1 p-8 bg-[var(--bg1)] border border-[var(--border0)] rounded-xl text-left space-y-4 hover:border-[var(--accent)]/40 transition-all shadow-2xl group active:scale-[0.98]">
            <div className="flex justify-between items-start">
                <div className="w-10 h-10 bg-[var(--accent)]/10 rounded flex items-center justify-center text-[var(--accent)] group-hover:bg-[var(--accent)]/20 transition-colors">{icon}</div>
                <span className="text-[10px] font-mono text-[var(--text3)] opacity-20 font-bold">{step}</span>
            </div>
            <div className="space-y-1">
                <h3 className="font-bold text-[var(--text0)] text-sm uppercase tracking-tight font-sans">{title}</h3>
                <p className="text-[11px] text-[var(--text3)] leading-relaxed font-sans">{desc}</p>
            </div>
        </button>
    )
}

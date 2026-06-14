import { useState, useEffect, useRef } from 'react'
import { Search, Folder, Settings, Image as ImageIcon, Loader2, Play, Info, ExternalLink, X, Clock, Database, History, LayoutDashboard } from 'lucide-react'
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

export default function App() {
  const [health, setHealth] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [indexing, setIndexing] = useState(false)
  const [searching, setSearching] = useState(false)
  const [discoveredFiles, setDiscoveredFiles] = useState<any[]>([])
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFile, setSelectedFile] = useState<any>(null)
  const [searchHistory, setSearchHistory] = useState<string[]>([])
  const [stats, setStats] = useState({ totalImages: 0, totalFolders: 0, lastScan: 'Never' })
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const checkHealth = () => {
      fetch('http://localhost:8080/api/health')
        .then(res => res.json())
        .then(data => { setHealth(data); setLoading(false); })
        .catch(() => { setHealth({ status: 'DOWN' }); setLoading(false); })
    }
    
    const fetchStats = () => {
        fetch('http://localhost:8080/api/stats')
            .then(res => res.json())
            .then(data => setStats(data))
            .catch(() => {});
    }

    checkHealth()
    fetchStats()
    const interval = setInterval(() => { checkHealth(); fetchStats(); }, 5000)
    
    // Keyboard Shortcut Ctrl+K
    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault()
            searchInputRef.current?.focus()
        }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
        clearInterval(interval)
        window.removeEventListener('keydown', handleKeyDown)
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
    setDiscoveredFiles([])
    setSelectedFile(null)
    
    if (!searchHistory.includes(query)) {
        setSearchHistory(prev => [query, ...prev].slice(0, 10))
    }

    try {
      const response = await fetch(`http://localhost:8080/api/search?query=${encodeURIComponent(query)}`)
      const data = await response.json()
      setDiscoveredFiles(data)
    } catch (error) {
    } finally {
      setSearching(false)
    }
  }

  const handleStartIndexing = async () => {
    if (!selectedPath) return
    setIndexing(true)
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
        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')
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

  return (
    <div className="flex h-screen bg-[#000c18] text-[#dee3e4] font-sans overflow-hidden select-none cursor-default">
      
      {/* 1. SIDEBAR */}
      <aside className="w-56 border-r border-[#00223a] flex flex-col bg-[#000c18] z-30">
        <div className="h-10 flex items-center px-4" style={{ WebkitAppRegion: 'drag' } as any}>
            <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-[#1085bb] rounded-sm flex items-center justify-center text-white text-[8px] font-black">L</div>
                <span className="text-[11px] font-black uppercase tracking-[0.2em] opacity-80">Luma</span>
            </div>
        </div>

        <nav className="mt-4 px-2 space-y-0.5 flex-1">
            <SidebarItem icon={<LayoutDashboard size={14} />} label="Dashboard" active={!selectedPath && discoveredFiles.length === 0} />
            <SidebarItem icon={<ImageIcon size={14} />} label="Library" active={discoveredFiles.length > 0} />
            <SidebarItem icon={<History size={14} />} label="History" />
            
            <div className="py-2 px-3 text-[9px] font-bold text-[#6688cc] uppercase tracking-widest mt-4">Sources</div>
            <SidebarItem icon={<Folder size={14} />} label="Local Folders" onClick={handleSelectFolder} />
            
            <div className="mt-8 px-3 space-y-2">
                <div className="text-[9px] font-bold text-[#6688cc] uppercase tracking-widest">Stats</div>
                <div className="space-y-1">
                    <StatItem label="Assets" value={stats.totalImages} />
                    <StatItem label="Folders" value={stats.totalFolders} />
                    <StatItem label="Last Scan" value={stats.lastScan} />
                </div>
            </div>
        </nav>

        {selectedPath && (
            <div className="m-3 p-3 bg-[#001424] rounded-lg border border-[#00223a] space-y-3">
                <div className="flex justify-between items-start text-[9px] font-black text-[#6688cc] uppercase">
                    <span>Active Path</span>
                    {indexing && <Loader2 size={10} className="animate-spin text-blue-400" />}
                </div>
                <p className="text-[10px] truncate opacity-50 font-mono italic">{selectedPath.split('/').pop()}</p>
                <button 
                    onClick={handleStartIndexing}
                    disabled={indexing}
                    className="w-full py-1.5 bg-[#1085bb]/10 hover:bg-[#1085bb]/20 border border-[#1085bb]/30 text-[#1085bb] text-[9px] font-black uppercase tracking-widest rounded transition-all"
                >
                    {indexing ? 'Syncing' : 'Refresh'}
                </button>
            </div>
        )}

        <div className="p-3 border-t border-[#00223a] bg-[#001424]/30">
            <div className="flex items-center gap-2 text-[8px] font-black uppercase text-[#6688cc]">
                <div className={`w-1.5 h-1.5 rounded-full ${health?.status === 'UP' ? 'bg-green-500 shadow-[0_0_5px_#22c55e]' : 'bg-red-500'}`} />
                {health?.status === 'UP' ? 'Engine Ready' : 'Engine Offline'}
            </div>
        </div>
      </aside>

      {/* 2. MAIN WORKSPACE */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#000c18] relative">
        
        {/* TOP TOOLBAR */}
        <header className="h-12 border-b border-[#00223a] flex items-center px-6 gap-4 bg-[#000c18] z-20" style={{ WebkitAppRegion: 'drag' } as any}>
            <form onSubmit={handleSearch} className="flex-1 max-w-xl no-drag" style={{ WebkitAppRegion: 'no-drag' } as any}>
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6688cc] opacity-40 group-focus-within:opacity-100 transition-opacity" size={12} />
                    <input 
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search workspace by description..."
                        className="w-full bg-[#001424] border border-[#00223a] rounded py-1.5 pl-10 pr-12 text-[11px] focus:outline-none focus:border-[#1085bb]/50 transition-all placeholder:text-[#6688cc]/30 select-text cursor-text shadow-inner"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none opacity-30">
                        <span className="text-[8px] font-bold border border-[#6688cc] rounded px-1">CTRL</span>
                        <span className="text-[8px] font-bold border border-[#6688cc] rounded px-1">K</span>
                    </div>
                </div>
            </form>
            <div className="ml-auto no-drag" style={{ WebkitAppRegion: 'no-drag' } as any}>
                <button className="p-1.5 hover:bg-[#00223a] rounded transition-colors text-[#6688cc]">
                    <Settings size={14} />
                </button>
            </div>
        </header>

        {/* CONTENT VIEW */}
        <section className="flex-1 overflow-y-auto custom-scrollbar bg-[#000c18]">
          <AnimatePresence mode="wait">
            {!selectedPath && discoveredFiles.length === 0 && !searching && stats.totalImages === 0 ? (
                <motion.div 
                    key="onboarding"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="h-full flex flex-col items-center justify-center p-12 space-y-12"
                >
                    <div className="text-center space-y-4">
                        <h1 className="text-6xl font-black tracking-tighter text-white uppercase italic">
                            Memory<br/>Retrieval
                        </h1>
                        <p className="text-[#6688cc] text-sm uppercase tracking-[0.3em] font-bold opacity-40">Luma Workspace v0.1</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
                        <OnboardingCard 
                            step="01" title="Connect Library" desc="Map local directories to Luma's index." 
                            onClick={handleSelectFolder} icon={<Database size={16} />}
                        />
                        <OnboardingCard step="02" title="Retrieve" desc="Search using natural language context." icon={<Search size={16} />} />
                    </div>
                </motion.div>
            ) : !searching && discoveredFiles.length === 0 ? (
                <motion.div 
                    key="dashboard"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="p-10 space-y-12"
                >
                    <div className="space-y-6">
                        <h2 className="text-[10px] font-black text-[#6688cc] uppercase tracking-[0.3em]">Recent Searches</h2>
                        <div className="flex flex-wrap gap-2">
                            {searchHistory.length > 0 ? searchHistory.map(q => (
                                <button 
                                    key={q}
                                    onClick={() => { setSearchQuery(q); handleSearch(undefined, q); }}
                                    className="px-3 py-1.5 bg-[#001424] border border-[#00223a] rounded text-[10px] font-bold text-[#6688cc] hover:border-[#1085bb]/50 hover:text-[#dee3e4] transition-all"
                                >
                                    {q}
                                </button>
                            )) : <p className="text-xs text-[#6688cc]/30 italic">No search history yet.</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                        <div className="space-y-6">
                            <h2 className="text-[10px] font-black text-[#6688cc] uppercase tracking-[0.3em]">Library Activity</h2>
                            <div className="p-6 bg-[#001424] border border-[#00223a] rounded-xl space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-[#6688cc]">Total Indexed Assets</span>
                                    <span className="text-xl font-black text-white font-mono">{stats.totalImages}</span>
                                </div>
                                <div className="h-[1px] bg-[#00223a] w-full" />
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-[#6688cc]">Connected Sources</span>
                                    <span className="text-xl font-black text-white font-mono">{stats.totalFolders}</span>
                                </div>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <h2 className="text-[10px] font-black text-[#6688cc] uppercase tracking-[0.3em]">Quick Tips</h2>
                            <div className="space-y-2">
                                {["Try 'blue passport photo'", "Use 'sunset at the beach'", "Search for 'screenshot with error'"].map(tip => (
                                    <div key={tip} className="text-[10px] font-mono text-[#6688cc]/60 bg-[#001424]/50 p-2 rounded border border-[#00223a]/50 italic">
                                        &gt; {tip}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </motion.div>
            ) : (
                <motion.div 
                    key="gallery"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="p-6"
                >
                    <div className="flex items-center justify-between mb-8 px-2">
                        <div className="flex items-center gap-3">
                            <h2 className="text-[10px] font-black text-[#6688cc] uppercase tracking-[0.4em]">Retrieval Results</h2>
                            <span className="text-[9px] font-bold text-[#1085bb] bg-[#1085bb]/10 px-2 py-0.5 rounded border border-[#1085bb]/20 font-mono">
                                {discoveredFiles.length} OBJECTS
                            </span>
                        </div>
                        {searching && <div className="flex items-center gap-2 text-[10px] font-bold text-blue-400 animate-pulse uppercase">Neural Inference Active</div>}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-12 gap-3 pb-20">
                        <AnimatePresence>
                        {discoveredFiles.map((file: any) => (
                            <AssetCard 
                                key={file.id} file={file} isSelected={selectedFile?.id === file.id}
                                onSelect={() => setSelectedFile(file)}
                            />
                        ))}
                        </AnimatePresence>
                    </div>
                </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      {/* 3. INSPECTOR PANEL */}
      <AnimatePresence>
        {selectedFile && (
            <motion.aside 
                initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }}
                className="w-80 border-l border-[#00223a] bg-[#001424] flex flex-col z-40 shadow-2xl"
            >
                <div className="h-12 flex items-center justify-between px-5 border-b border-[#00223a]">
                    <span className="text-[10px] font-black text-[#6688cc] uppercase tracking-widest font-mono">Asset Metadata</span>
                    <button onClick={() => setSelectedFile(null)} className="p-1.5 hover:bg-[#00223a] rounded text-[#6688cc] transition-colors">
                        <X size={14} />
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-5 space-y-8">
                    <div className="aspect-square bg-[#000c18] rounded-xl border border-[#00223a] overflow-hidden group relative flex items-center justify-center shadow-inner">
                        {selectedFile.thumbnailPath ? (
                            <img 
                                src={`http://localhost:8080/api/media/thumbnail?path=${encodeURIComponent(selectedFile.thumbnailPath)}`}
                                className="w-full h-full object-contain p-2"
                            />
                        ) : <ImageIcon size={48} className="opacity-5" />}
                        <button 
                            onClick={() => window.electronAPI.openFile(selectedFile.path)}
                            className="absolute inset-0 bg-[#000c18]/80 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center gap-3 text-[10px] font-black text-white uppercase tracking-widest font-mono"
                        >
                            <ExternalLink size={20} className="text-[#1085bb]" />
                            Open Original
                        </button>
                    </div>

                    <div className="space-y-6">
                        <InspectorItem label="Identifier" value={selectedFile.id} mono />
                        <InspectorItem label="Filename" value={selectedFile.filename} />
                        <div className="space-y-1.5">
                            <h4 className="text-[9px] font-black text-[#6688cc] uppercase tracking-widest opacity-40 font-mono">Neural Confidence</h4>
                            <div className="flex items-center gap-3">
                                <div className="flex-1 h-1.5 bg-[#000c18] rounded-full overflow-hidden border border-[#00223a]">
                                    <div className="h-full bg-cyan-500" style={{ width: `${Math.round((selectedFile.confidence || 0.9) * 100)}%` }} />
                                </div>
                                <span className="text-[10px] font-black text-cyan-400 font-mono">{Math.round((selectedFile.confidence || 0.9) * 100)}%</span>
                            </div>
                        </div>
                        <InspectorItem label="System Path" value={selectedFile.path} mono bg />
                    </div>
                </div>

                <div className="p-5 border-t border-[#00223a] bg-[#000c18]/50 space-y-2">
                    <button 
                        onClick={() => window.electronAPI.showInFolder(selectedFile.path)}
                        className="w-full py-2.5 bg-[#1085bb] text-white text-[10px] font-black rounded uppercase tracking-widest hover:bg-[#1499cc] transition-all font-mono shadow-lg shadow-blue-900/20 active:scale-95"
                    >
                        Reveal in Explorer
                    </button>
                    <button 
                        onClick={() => navigator.clipboard.writeText(selectedFile.path)}
                        className="w-full py-2 bg-transparent border border-[#00223a] text-[#6688cc] text-[9px] font-black rounded uppercase tracking-widest hover:bg-[#00223a] transition-all font-mono"
                    >
                        Copy Absolute Path
                    </button>
                </div>
            </motion.aside>
        )}
      </AnimatePresence>
    </div>
  )
}

function AssetCard({ file, isSelected, onSelect }: { file: any, isSelected: boolean, onSelect: () => void }) {
    const [imgError, setImgError] = useState(false);
    const confidence = file.confidence || 0.9;
    
    return (
        <motion.div 
            layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            onClick={onSelect}
            className={`aspect-square bg-[#001424] rounded border flex flex-col items-center justify-center group relative overflow-hidden transition-all duration-500 cursor-pointer
                ${isSelected ? 'border-[#1085bb] ring-1 ring-[#1085bb]/20 scale-[0.96]' : 'border-[#00223a] hover:border-[#6688cc]/30'}
                ${confidence < 0.65 ? 'opacity-30 grayscale hover:opacity-100 hover:grayscale-0' : 'opacity-100'}
            `}
        >
            {file.thumbnailPath && !imgError ? (
            <img 
                src={`http://localhost:8080/api/media/thumbnail?path=${encodeURIComponent(file.thumbnailPath)}`}
                alt={file.filename}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            ) : (
            <div className="flex flex-col items-center gap-1.5 opacity-10 group-hover:opacity-30 transition-opacity">
                <ImageIcon size={24} className="text-white" strokeWidth={1} />
                <span className="text-[7px] font-mono uppercase tracking-tighter px-2 truncate w-full text-center">
                    {imgError ? 'Format Error' : 'No Preview'}
                </span>
            </div>
            )}
            
            {confidence >= 0.85 && (
                <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-[#1085bb] text-white text-[7px] font-black rounded uppercase tracking-tighter z-30 shadow-xl font-mono">
                    Strong Match
                </div>
            )}
            
            <div className={`absolute bottom-0 left-0 h-0.5 bg-[#1085bb] transition-all duration-500`} style={{ width: `${Math.round(confidence * 100)}%` }} />
        </motion.div>
    );
}

function SidebarItem({ icon, label, active = false, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded transition-all ${active ? 'bg-[#1085bb] text-white shadow-lg' : 'text-[#6688cc] hover:bg-[#00223a] hover:text-[#dee3e4]'}`}
    >
      <div className="opacity-80">{icon}</div>
      <span className="text-[10px] font-black tracking-widest uppercase font-mono">{label}</span>
    </button>
  )
}

function StatItem({ label, value }: any) {
    return (
        <div className="flex justify-between items-center text-[9px] font-mono">
            <span className="text-[#6688cc] opacity-40 uppercase">{label}</span>
            <span className="text-white font-bold">{value}</span>
        </div>
    )
}

function InspectorItem({ label, value, mono = false, bg = false }: any) {
    return (
        <div className="space-y-1.5">
            <h4 className="text-[9px] font-black text-[#6688cc] uppercase tracking-widest opacity-40 font-mono">{label}</h4>
            <p className={`text-[10px] leading-relaxed ${mono ? 'font-mono' : 'font-bold text-[#dee3e4]'} ${bg ? 'bg-[#000c18] p-2 rounded border border-[#00223a]' : ''} break-all`}>
                {value}
            </p>
        </div>
    )
}

function OnboardingCard({ step, title, desc, icon, onClick }: any) {
    return (
        <button onClick={onClick} className="flex-1 p-10 bg-[#001424] border border-[#00223a] rounded-2xl text-left space-y-4 hover:border-[#1085bb]/40 transition-all shadow-2xl group active:scale-95">
            <div className="flex justify-between items-start">
                <div className="w-10 h-10 bg-[#1085bb]/10 rounded-lg flex items-center justify-center text-[#1085bb] group-hover:bg-[#1085bb]/20 transition-colors">
                    {icon}
                </div>
                <span className="text-[10px] font-black text-[#6688cc] opacity-20 font-mono">{step}</span>
            </div>
            <div className="space-y-1">
                <h3 className="font-bold text-white text-base uppercase tracking-tight">{title}</h3>
                <p className="text-xs text-[#6688cc] leading-relaxed">{desc}</p>
            </div>
        </button>
    )
}

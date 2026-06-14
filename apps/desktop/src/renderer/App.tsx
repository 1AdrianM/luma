import { useState, useEffect } from 'react'
import { Search, Folder, Settings, Image as ImageIcon, Loader2, Play } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<string | null>;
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

  useEffect(() => {
    const checkHealth = () => {
      fetch('http://localhost:8080/api/health')
        .then(res => res.json())
        .then(data => {
          setHealth(data)
          setLoading(false)
        })
        .catch((err) => {
          console.error('Backend health check failed:', err)
          setHealth({ status: 'DOWN' })
          setLoading(false)
        })
    }
    
    checkHealth()
    const interval = setInterval(checkHealth, 5000)
    return () => clearInterval(interval)
  }, [])

  const handleSelectFolder = async () => {
    try {
      if (!window.electronAPI) {
        alert('Electron API not found. Are you running in a web browser instead of Electron?')
        return
      }
      const path = await window.electronAPI.selectFolder()
      if (path) {
        setSelectedPath(path)
      }
    } catch (e) {
      console.error('Folder selection failed:', e)
    }
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    setSearching(true)
    setDiscoveredFiles([])
    
    try {
      const response = await fetch(`http://localhost:8080/api/search?query=${encodeURIComponent(searchQuery)}`)
      const data = await response.json()
      setDiscoveredFiles(data)
    } catch (error) {
      console.error('Search failed:', error)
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
              setDiscoveredFiles(prev => [metadata, ...prev].slice(0, 100))
            } catch (e) {
              console.error('Failed to parse metadata:', e)
            }
          }
        })
      }
    } catch (error) {
      console.error('Indexing failed:', error)
    } finally {
      setIndexing(false)
    }
  }

  return (
    <div className="flex h-screen bg-[#000c18] text-[#dee3e4] font-sans overflow-hidden select-none cursor-default">
      {/* Sidebar - Integrated with Window Dragging */}
      <aside className="w-64 border-r border-[#00223a] bg-[#000c18] flex flex-col shadow-xl z-20">
        {/* Custom Drag Region for TitleBar effect */}
        <div className="h-10 w-full" style={{ WebkitAppRegion: 'drag' } as any} />
        
        <div className="px-6 mb-8">
            <div className="text-xl font-black bg-gradient-to-r from-[#1085bb] to-[#30b3a6] bg-clip-text text-transparent flex items-center gap-2">
            <div className="w-5 h-5 bg-[#1085bb] rounded flex items-center justify-center text-white text-[10px] font-black shadow-[0_0_15px_rgba(16,133,187,0.4)]">L</div>
            Luma
            </div>
        </div>
        
        <nav className="flex flex-col gap-0.5 px-3">
          <SidebarItem icon={<Search size={16} />} label="Search" active={!selectedPath && discoveredFiles.length === 0} />
          <SidebarItem icon={<ImageIcon size={16} />} label="Library" active={discoveredFiles.length > 0} />
          <SidebarItem 
            icon={<Folder size={16} />} 
            label="Folders" 
            onClick={handleSelectFolder}
          />
        </nav>

        <div className="px-4 mt-6">
            {selectedPath && (
            <div className="p-3 bg-[#001424] rounded-lg border border-[#00223a] shadow-inner relative overflow-hidden group">
                <div className="text-[9px] text-[#6688cc] uppercase font-black tracking-widest mb-2 flex justify-between">
                    <span>Workspace</span>
                    {indexing && <span className="text-blue-400 animate-pulse">Sync</span>}
                </div>
                <div className="text-[11px] truncate text-[#dee3e4] mb-3 opacity-60 font-mono italic">{selectedPath.split('/').pop()}</div>
                
                {indexing && (
                    <div className="h-0.5 w-full bg-[#000c18] rounded-full overflow-hidden mb-3">
                        <motion.div 
                            className="h-full bg-gradient-to-r from-[#1085bb] to-[#30b3a6]"
                            initial={{ width: "0%" }}
                            animate={{ width: "100%" }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        />
                    </div>
                )}

                <button 
                onClick={handleStartIndexing}
                disabled={indexing}
                className="w-full flex items-center justify-center gap-2 bg-[#1085bb] hover:bg-[#1499cc] disabled:bg-[#00223a] py-1.5 rounded text-[10px] font-black text-white uppercase tracking-wider transition-all active:scale-95"
                >
                {indexing ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                {indexing ? 'Indexing' : 'Refresh'}
                </button>
            </div>
            )}
        </div>

        <div className="mt-auto p-4 border-t border-[#00223a] bg-[#001424]/30">
          <div className="px-2 py-2 text-[9px] text-[#6688cc] flex items-center gap-2 uppercase tracking-widest font-black mb-2">
            <div className={`w-1.5 h-1.5 rounded-full ${health?.status === 'UP' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-red-500'}`} />
            {loading ? 'Boot' : (health?.status === 'UP' ? 'Engine Ready' : 'Offline')}
          </div>
          <SidebarItem icon={<Settings size={16} />} label="Settings" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#000c18]">
        {/* Native Style Toolbar */}
        <header className="h-16 border-b border-[#00223a] flex items-center px-6 bg-[#000c18] z-10" style={{ WebkitAppRegion: 'drag' } as any}>
          <form onSubmit={handleSearch} className="relative w-full max-w-xl no-drag" style={{ WebkitAppRegion: 'no-drag' } as any}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6688cc]" size={14} />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Recover by description..."
              className="w-full bg-[#001424] border border-[#00223a] rounded py-1.5 pl-10 pr-4 focus:outline-none focus:border-[#1085bb]/50 transition-all text-xs text-[#dee3e4] placeholder:text-[#6688cc]/30 select-text cursor-text shadow-inner"
            />
          </form>
          
          <div className="ml-auto flex items-center gap-4 no-drag" style={{ WebkitAppRegion: 'no-drag' } as any}>
             <div className="text-[10px] font-black text-[#1085bb] bg-[#1085bb]/5 px-2 py-1 border border-[#1085bb]/10 rounded uppercase tracking-[0.2em]">
                Local-AI
             </div>
          </div>
        </header>

        {/* Content Area */}
        <section className="flex-1 overflow-y-auto custom-scrollbar bg-[#000c18]">
          <AnimatePresence mode="wait">
            {!selectedPath && discoveredFiles.length === 0 && !searching ? (
              <motion.div 
                key="welcome"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="h-full flex flex-col items-center justify-center max-w-4xl mx-auto text-center p-12"
              >
                <div className="space-y-4">
                  <h1 className="text-6xl font-black tracking-tighter text-white">
                    Search memories,<br/>not filenames.
                  </h1>
                  <p className="text-[#6688cc] text-xl font-light leading-relaxed max-w-xl mx-auto">
                    Luma indexes your local images semantically. Describe what you remember, and it will be retrieved instantly.
                  </p>
                </div>
                
                <div className="flex gap-6 w-full mt-16 max-w-3xl">
                    <div className="flex-1 p-8 bg-[#001424] border border-[#00223a] rounded-2xl text-left space-y-4 hover:border-[#1085bb]/30 transition-all shadow-2xl group">
                        <div className="w-10 h-10 bg-[#1085bb]/10 rounded-lg flex items-center justify-center group-hover:bg-[#1085bb]/20 transition-colors">
                            <Folder size={20} className="text-[#1085bb]" />
                        </div>
                        <h3 className="font-bold text-white text-base">Connect Library</h3>
                        <p className="text-xs text-[#6688cc] leading-relaxed">Map your local photo directories to Luma's local neural index.</p>
                        <button 
                            onClick={handleSelectFolder}
                            className="w-full py-2.5 bg-[#1085bb] hover:bg-[#1499cc] text-white text-[10px] font-black rounded uppercase tracking-widest transition-all shadow-lg active:scale-95"
                        >
                            Select Folders
                        </button>
                    </div>

                    <div className="flex-1 p-8 bg-[#001424] border border-[#00223a] rounded-2xl text-left space-y-4 shadow-2xl">
                        <div className="w-10 h-10 bg-[#30b3a6]/10 rounded-lg flex items-center justify-center">
                            <Search size={20} className="text-[#30b3a6]" />
                        </div>
                        <h3 className="font-bold text-white text-base">Natural Search</h3>
                        <p className="text-xs text-[#6688cc] leading-relaxed">Describe objects, colors, or moods. No tags or organization required.</p>
                        <div className="text-[10px] text-[#6688cc] font-mono bg-[#000c18] p-3 rounded border border-[#00223a] italic">
                           &gt; "screenshot with docker error"
                        </div>
                    </div>
                </div>
                
                <div className="flex justify-center gap-12 text-[10px] text-[#6688cc] uppercase font-black tracking-[0.4em] opacity-30 mt-16">
                    <span>100% Private</span>
                    <span>Local CLIP AI</span>
                    <span>Zero Cloud</span>
                </div>
              </motion.div>
            ) : (
              <div className="p-6 space-y-8">
                <div className="flex items-end justify-between border-b border-[#00223a] pb-6">
                  <div>
                    <h2 className="text-2xl font-black text-white tracking-tight uppercase">
                        {indexing ? 'Indexing Workspace...' : (searching ? 'Neural Inference...' : 'Recovered Assets')}
                    </h2>
                    <p className="text-[10px] text-[#6688cc] mt-1 uppercase tracking-[0.2em] font-black opacity-50">
                        {discoveredFiles.length} matches located in local storage
                    </p>
                  </div>
                  {indexing && (
                      <div className="flex items-center gap-2 px-4 py-2 bg-[#1085bb]/10 text-[#1085bb] border border-[#1085bb]/20 rounded text-[9px] font-black tracking-widest uppercase shadow-glow">
                         <Loader2 size={10} className="animate-spin" /> Deep Scan Active
                      </div>
                  )}
                </div>

                {discoveredFiles.length === 0 && !indexing && !searching ? (
                    <div className="h-96 flex flex-col items-center justify-center text-[#6688cc]/20 space-y-4">
                        <Search size={48} strokeWidth={3} />
                        <p className="text-xs font-black uppercase tracking-[0.3em]">Zero semantic matches</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-12 gap-3 pb-20">
                        <AnimatePresence>
                        {discoveredFiles.map((file: any) => (
                            <motion.div 
                                key={file.id}
                                layout
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className={`aspect-square bg-[#001424] rounded border flex flex-col items-center justify-center group relative overflow-hidden transition-all duration-500
                                    ${(file.confidence || 0.9) >= 0.85 ? 'border-[#1085bb]/50 shadow-[0_0_20px_rgba(16,133,187,0.15)] ring-1 ring-[#1085bb]/20' : 'border-[#00223a]'}
                                    ${(file.confidence || 0.9) < 0.65 ? 'opacity-30 grayscale hover:opacity-100 hover:grayscale-0' : 'opacity-100'}
                                `}
                            >
                                {file.thumbnailPath ? (
                                <img 
                                    src={`http://localhost:8080/api/media/thumbnail?path=${encodeURIComponent(file.thumbnailPath)}`}
                                    alt={file.filename}
                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                />
                                ) : (
                                <div className="p-4 opacity-5">
                                    <ImageIcon size={32} className="text-white" />
                                </div>
                                )}
                                
                                {/* Pro Confidence Indicator */}
                                {(file.confidence || 0.9) >= 0.85 && (
                                    <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-[#1085bb] text-white text-[7px] font-black rounded uppercase tracking-tighter z-30 shadow-xl">
                                        Strong
                                    </div>
                                )}

                                {/* Hover Desktop Overlay */}
                                <div className="absolute inset-0 bg-[#000c18]/95 opacity-0 group-hover:opacity-100 transition-all duration-200 flex flex-col p-3 justify-between z-40 border border-[#1085bb]/40 rounded">
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-black text-white truncate text-left uppercase tracking-tighter">{file.filename}</p>
                                        <p className="text-[8px] text-[#1085bb] text-left font-bold tracking-widest uppercase">MATCH {Math.round((file.confidence || 0.9) * 100)}%</p>
                                    </div>
                                    <div className="space-y-1.5">
                                        <button className="w-full py-1.5 bg-[#1085bb] text-white text-[8px] font-black rounded uppercase tracking-widest hover:bg-[#1499cc] transition-colors shadow-lg active:scale-95">
                                            Open
                                        </button>
                                        <button className="w-full py-1.5 bg-transparent border border-[#00223a] text-[#6688cc] text-[7px] font-black rounded uppercase tracking-widest hover:bg-[#00223a] transition-colors">
                                            Copy Path
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                        </AnimatePresence>
                    </div>
                )}
              </div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  )
}

function SidebarItem({ icon, label, active = false, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded transition-all ${active ? 'bg-[#1085bb] text-white shadow-[0_4px_10px_rgba(16,133,187,0.2)]' : 'text-[#6688cc] hover:bg-[#00223a] hover:text-[#dee3e4]'}`}
    >
      <div className={`${active ? 'scale-110' : 'scale-100'} transition-transform opacity-80`}>{icon}</div>
      <span className="text-[10px] font-black tracking-widest uppercase">{label}</span>
    </button>
  )
}

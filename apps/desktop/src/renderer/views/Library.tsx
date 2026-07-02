import { motion } from 'framer-motion'
import { Folder, ChevronRight } from 'lucide-react'
import { SectionTitle } from '../components/Primitives'
import { AssetCard } from '../components/AssetCard'
import type { Metadata } from '../types'

export interface SourceDto {
    path: string
    name: string
    assetCount: number
    lastScan: string
}

export function Library({
    sources,
    assets,
    selectedFile,
    onSelect,
    onOpen,
    onContextMenu,
    onBrowse,
}: {
    sources: SourceDto[]
    assets: Metadata[]
    selectedFile: Metadata | null
    onSelect: (f: Metadata) => void
    onOpen: (p: string) => void
    onContextMenu: (e: React.MouseEvent, f: Metadata) => void
    onBrowse?: (s: SourceDto) => void
}) {
    return (
        <motion.div key="library" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-12">
            <section>
                <SectionTitle label="CONNECTED SOURCES" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sources.map(s => (
                        <div key={s.path} onClick={() => onBrowse?.(s)} className="p-5 bg-[var(--bg2)] border border-[var(--border0)] rounded-lg hover:border-[var(--accent)]/40 transition-all group cursor-pointer">
                            <div className="flex justify-between items-start mb-4">
                                <div className="w-8 h-8 bg-[var(--accent)]/10 rounded flex items-center justify-center text-[var(--accent)]"><Folder size={16} /></div>
                                <span className="text-[10px] font-mono text-[var(--text3)] opacity-40 uppercase tracking-tighter">Local Source</span>
                            </div>
                            <h3 className="text-[13px] font-bold text-[var(--text0)] mb-1 truncate">{s.name}</h3>
                            <div className="flex justify-between items-center pt-3 border-t border-[var(--border0)]/50">
                                <span className="text-[10px] font-black text-[var(--accent)] font-mono">{s.assetCount} ASSETS</span>
                                <span className="text-[9px] font-black uppercase tracking-widest text-[var(--text3)] group-hover:text-[var(--text1)] flex items-center gap-1 transition-colors">BROWSE <ChevronRight size={10} /></span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
            <section>
                <SectionTitle label="GLOBAL ASSETS" />
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2.5 pb-20">
                    {assets.map((file) => (
                        <AssetCard key={file.id} file={file} isSelected={selectedFile?.id === file.id} onSelect={() => onSelect(file)} onOpen={() => onOpen(file.path)} onContextMenu={(e) => onContextMenu(e, file)} />
                    ))}
                </div>
            </section>
        </motion.div>
    )
}
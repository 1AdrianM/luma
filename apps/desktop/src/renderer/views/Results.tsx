import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { AssetCard } from '../components/AssetCard'
import type { Metadata } from '../types'

export function Results({
    files,
    selectedFile,
    indexing,
    searching,
    onSelect,
    onOpen,
    onContextMenu,
}: {
    files: Metadata[]
    selectedFile: Metadata | null
    indexing: boolean
    searching: boolean
    onSelect: (f: Metadata) => void
    onOpen: (p: string) => void
    onContextMenu: (e: React.MouseEvent, f: Metadata) => void
}) {
    return (
        <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6">
            <div className="flex items-center justify-between mb-8 px-2">
                <div className="flex items-center gap-3">
                    <h2 className="text-[10px] font-black text-[var(--text3)] uppercase tracking-[0.4em]">{indexing ? 'Indexing Stream' : 'Retrieval Results'}</h2>
                    <span className="text-[10px] font-bold text-[var(--accent)] bg-[var(--accent)]/5 px-2 py-0.5 rounded border border-[var(--accent)]/10 font-mono">{files.length} ITEMS</span>
                </div>
                {searching && !indexing && <div className="text-[10px] font-bold text-blue-400 animate-pulse uppercase font-mono tracking-widest">Neural Inference Active</div>}
                {indexing && (
                    <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--accent)] uppercase font-mono tracking-widest">
                        <Loader2 size={12} className="animate-spin" />
                        Indexing {files.length} assets
                    </div>
                )}
            </div>
            {indexing && (
                <div className="h-0.5 w-full bg-[var(--bg0)] rounded-full overflow-hidden mb-6">
                    <motion.div initial={{ width: '0%' }} animate={{ width: `${Math.min(files.length, 100)}%` }} transition={{ duration: 0.4 }} className="h-full bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]" />
                </div>
            )}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-12 gap-2.5 pb-20">
                {files.map((file) => (
                    <AssetCard key={file.id} file={file} isSelected={selectedFile?.id === file.id} onSelect={() => onSelect(file)} onOpen={() => onOpen(file.path)} onContextMenu={(e) => onContextMenu(e, file)} />
                ))}
            </div>
        </motion.div>
    )
}
import { motion } from 'framer-motion'
import { ExternalLink, X, Info, Folder } from 'lucide-react'
import type { Metadata } from '../types'

export function InspectorPanel({
    file,
    onClose,
    onOpen,
    onReveal,
}: {
    file: Metadata | null
    onClose: () => void
    onOpen: (path: string) => void
    onReveal: (path: string) => void
}) {
    if (!file) return null
    const confidence = file.confidence ?? 0.9
    return (
        <motion.aside initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }} className="w-72 border-l border-[var(--border0)] bg-[var(--bg2)] flex flex-col z-40 shadow-2xl">
            <div className="h-11 flex items-center justify-between px-4 border-b border-[var(--border0)] bg-[var(--bg1)]">
                <span className="text-[10px] font-black text-[var(--text3)] uppercase tracking-widest font-mono">Metadata</span>
                <button onClick={onClose} className="p-1 hover:bg-[var(--bg3)] rounded text-[var(--text3)] transition-colors"><X size={14} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                <div className="aspect-square bg-[var(--bg0)] rounded border border-[var(--border0)] overflow-hidden group relative flex items-center justify-center shadow-inner">
                    {file.thumbnailPath ? (
                        <img src={`http://localhost:8080/api/media/thumbnail?path=${encodeURIComponent(file.thumbnailPath)}`} className="w-full h-full object-contain p-2" />
                    ) : <Info size={32} className="opacity-5" />}
                    <button onClick={() => onOpen(file.path)} className="absolute inset-0 bg-[var(--bg0)]/90 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center gap-2 text-[10px] font-bold text-white uppercase tracking-widest font-mono"><ExternalLink size={16} className="text-[var(--accent)]" /> Open Original</button>
                </div>
                <div className="space-y-5">
                    <InspectorItem label="Identifier" value={file.id} mono />
                    <InspectorItem label="Filename" value={file.filename} />
                    <div className="space-y-1.5">
                        <h4 className="text-[9px] font-medium text-[var(--text3)] uppercase tracking-[0.06em] font-mono">Neural Match</h4>
                        <div className="flex items-center gap-3">
                            <div className="flex-1 h-0.5 bg-[var(--bg0)] rounded-full overflow-hidden border border-[var(--border0)]">
                                <div className="h-full bg-[var(--accent)]" style={{ width: `${Math.round(confidence * 100)}%` }} />
                            </div>
                            <span className="text-[10px] font-bold text-[var(--text0)] font-mono">{Math.round(confidence * 100)}%</span>
                        </div>
                    </div>
                    <InspectorItem label="Path" value={file.path} mono bg />
                </div>
            </div>
            <div className="p-4 border-t border-[var(--border0)] bg-[var(--bg1)] space-y-2">
                <button onClick={() => onReveal(file.path)} className="w-full py-1.5 bg-[var(--accent)] text-white text-[10px] font-bold rounded uppercase tracking-widest hover:brightness-110 active:scale-95 font-mono flex items-center justify-center gap-2"><Folder size={11} /> Reveal in Finder</button>
            </div>
        </motion.aside>
    )
}

export function InspectorItem({ label, value, mono = false, bg = false }: any) {
    return (
        <div className="space-y-1.5 font-sans">
            <h4 className="text-[9px] font-black text-[var(--text3)] uppercase tracking-[0.06em] font-mono">{label}</h4>
            <p className={`text-[11px] leading-relaxed ${mono ? 'font-mono text-[var(--text2)]' : 'font-semibold text-[var(--text1)]'} ${bg ? 'bg-[var(--bg0)] p-2 rounded border border-[var(--border0)]' : ''} break-all`}>{value}</p>
        </div>
    )
}
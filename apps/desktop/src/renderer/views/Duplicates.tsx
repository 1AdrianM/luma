import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { SectionTitle } from '../components/Primitives'

export interface DuplicateGroupDto {
    originalId: string
    duplicates: any[]
    similarityScore: number
}

export function Duplicates({ groups, loading, onReveal }: { groups: DuplicateGroupDto[], loading: boolean, onReveal: (path: string) => void }) {
    return (
        <motion.div key="duplicates" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-10 max-w-5xl">
            <div className="flex items-center justify-between border-b border-[var(--border0)] pb-6">
                <div>
                    <h2 className="text-2xl font-black text-white tracking-tight uppercase font-mono">Deduplication Engine</h2>
                    <p className="text-[10px] text-[var(--text3)] mt-1 uppercase tracking-[0.2em] font-black opacity-50 font-mono">Groups with &gt;98% neural similarity</p>
                </div>
                {loading && <Loader2 size={16} className="animate-spin text-[var(--accent)]" />}
            </div>
            <div className="space-y-6">
                {groups.length > 0 ? groups.map(group => (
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
                                    <button onClick={() => onReveal(file.path)} className="w-full py-1 bg-[var(--bg2)] text-[8px] font-black uppercase text-[var(--accent)] border border-[var(--accent)]/20 rounded">Reveal</button>
                                </div>
                            ))}
                        </div>
                    </div>
                )) : !loading && <p className="text-[11px] text-[var(--text3)] font-mono italic">No duplicates detected in library.</p>}
            </div>
        </motion.div>
    )
}
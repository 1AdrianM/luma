import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2, Trash2, Check, RotateCcw } from 'lucide-react'
import { SectionTitle } from '../components/Primitives'

export interface DuplicateGroupDto {
    originalId: string
    duplicates: any[]
    similarityScore: number
}

interface TrashState {
    trashingId: string | null
    trashedIds: Set<string>
    toast: { msg: string; restored?: boolean } | null
}

const API = 'http://localhost:8080'

export function Duplicates({
    groups,
    loading,
    onReveal,
    onRefresh,
}: {
    groups: DuplicateGroupDto[]
    loading: boolean
    onReveal: (path: string) => void
    onRefresh?: () => void
}) {
    const [state, setState] = useState<TrashState>({
        trashingId: null,
        trashedIds: new Set(),
        toast: null,
    })
    const [resolvedGroups, setResolvedGroups] = useState<Set<string>>(new Set())

    const handleTrash = async (id: string) => {
        setState(prev => ({ ...prev, trashingId: id, toast: null }))
        try {
            const res = await fetch(`${API}/api/library/assets/${id}`, { method: 'DELETE' })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const body = await res.json()
            setState(prev => ({
                trashingId: null,
                trashedIds: new Set([...prev.trashedIds, id]),
                toast: { msg: `Trashed — restore from ~/.luma/trash/` },
            }))
            onRefresh?.()
        } catch (e) {
            setState(prev => ({
                ...prev,
                trashingId: null,
                toast: { msg: `Trash failed: ${(e as Error).message}` },
            }))
        }
        setTimeout(() => setState(prev => ({ ...prev, toast: null })), 4000)
    }

    const handleResolve = (groupId: string) => {
        setResolvedGroups(prev => new Set([...prev, groupId]))
    }

    return (
        <motion.div key="duplicates" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-10 max-w-5xl">
            <div className="flex items-center justify-between border-b border-[var(--border0)] pb-6">
                <div>
                    <h2 className="text-2xl font-black text-white tracking-tight uppercase font-mono">Deduplication Engine</h2>
                    <p className="text-[10px] text-[var(--text3)] mt-1 uppercase tracking-[0.2em] font-black opacity-50 font-mono">Groups with &gt;98% neural similarity · trashed to ~/.luma/trash/</p>
                </div>
                {loading && <Loader2 size={16} className="animate-spin text-[var(--accent)]" />}
            </div>

            {state.toast && (
                <div className={`fixed bottom-12 right-12 z-50 px-4 py-2.5 rounded-md border text-[10px] font-mono uppercase tracking-widest shadow-2xl ${state.toast.restored ? 'border-[var(--accent)]/40 bg-[var(--bg1)] text-[var(--accent)]' : 'border-[var(--border0)] bg-[var(--bg1)] text-[var(--text1)]'}`}>
                    {state.toast.msg}
                </div>
            )}

            <div className="space-y-6">
                {groups.length > 0 ? groups.map(group => {
                    const resolved = resolvedGroups.has(group.originalId)
                    return (
                        <div key={group.originalId} className={`bg-[var(--bg1)] border rounded-lg p-4 space-y-4 transition-opacity ${resolved ? 'border-[var(--border0)] opacity-40' : 'border-[var(--border0)]'}`}>
                            <div className="flex justify-between items-center text-[10px] font-mono">
                                <span className="text-[var(--text3)] uppercase">{resolved ? 'Resolved Group' : 'Potential Duplicate Group'}</span>
                                <div className="flex items-center gap-3">
                                    <span className="text-[var(--accent)] font-bold">SIMILARITY: {Math.round(group.similarityScore * 100)}%</span>
                                    {!resolved && (
                                        <button
                                            onClick={() => handleResolve(group.originalId)}
                                            className="flex items-center gap-1 px-2 py-0.5 text-[8px] font-black uppercase text-[var(--text3)] hover:text-[var(--text0)] border border-[var(--border0)] hover:border-[var(--text3)] rounded transition-colors"
                                        >
                                            <Check size={9} /> Keep Original
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="flex gap-4 overflow-x-auto pb-2">
                                {group.duplicates.map((file: any) => {
                                    const trashed = state.trashedIds.has(file.id)
                                    const isTrashing = state.trashingId === file.id
                                    const isOriginal = file.id === group.originalId
                                    return (
                                        <div key={file.id} className={`w-32 flex-shrink-0 space-y-2 transition-opacity ${trashed ? 'opacity-30' : 'opacity-100'}`}>
                                            <div className="aspect-square bg-[var(--bg0)] rounded border border-[var(--border0)] overflow-hidden relative">
                                                {file.thumbnailPath ? (
                                                    <img src={`${API}/api/media/thumbnail?path=${encodeURIComponent(file.thumbnailPath)}`} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center">
                                                        <span className="text-[8px] font-mono text-[var(--text-dead)] uppercase">No thumb</span>
                                                    </div>
                                                )}
                                                {isOriginal && !trashed && (
                                                    <div className="absolute top-1 left-1 px-1 py-0.5 bg-[var(--accent)] text-white text-[7px] font-black uppercase tracking-widest rounded font-mono">Original</div>
                                                )}
                                                {trashed && (
                                                    <div className="absolute inset-0 bg-[var(--bg0)]/80 flex items-center justify-center">
                                                        <span className="text-[8px] font-mono uppercase text-[var(--text3)] tracking-widest">Trashed</span>
                                                    </div>
                                                )}
                                            </div>
                                            <p className="text-[9px] font-mono text-[var(--text3)] truncate">{file.filename}</p>
                                            <div className="flex gap-1">
                                                <button
                                                    onClick={() => onReveal(file.path)}
                                                    disabled={trashed}
                                                    className="flex-1 py-1 bg-[var(--bg2)] text-[8px] font-black uppercase text-[var(--accent)] border border-[var(--accent)]/20 rounded disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--bg3)] transition-colors"
                                                >
                                                    Reveal
                                                </button>
                                                {!isOriginal && !trashed && (
                                                    <button
                                                        onClick={() => handleTrash(file.id)}
                                                        disabled={isTrashing}
                                                        className="flex-1 py-1 bg-[var(--bg2)] text-[8px] font-black uppercase text-red-400 border border-red-400/20 rounded hover:bg-red-500/10 hover:border-red-400/40 transition-colors flex items-center justify-center"
                                                        title="Move to ~/.luma/trash/"
                                                    >
                                                        {isTrashing ? <Loader2 size={9} className="animate-spin" /> : <Trash2 size={9} />}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )
                }) : !loading && <p className="text-[11px] text-[var(--text3)] font-mono italic">No duplicates detected in library.</p>}
            </div>
        </motion.div>
    )
}
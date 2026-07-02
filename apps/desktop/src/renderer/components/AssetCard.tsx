import { motion } from 'framer-motion'
import { Image as ImageIcon } from 'lucide-react'
import { useState } from 'react'
import type { Metadata } from '../types'

export function AssetCard({
    file,
    isSelected,
    onSelect,
    onOpen,
    onContextMenu,
}: {
    file: Metadata
    isSelected: boolean
    onSelect: () => void
    onOpen: () => void
    onContextMenu: (e: React.MouseEvent) => void
}) {
    const [imgError, setImgError] = useState(false)
    const confidence = file.confidence ?? 0.9
    const hasThumb = !!file.thumbnailPath && !imgError
    return (
        <motion.div
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={onSelect}
            onDoubleClick={onOpen}
            onContextMenu={onContextMenu}
            className={`aspect-square bg-[var(--bg1)] rounded-sm border flex flex-col items-center justify-center group relative overflow-hidden transition-all duration-300 cursor-pointer ${isSelected ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/20' : 'border-[var(--border0)] hover:border-[var(--text3)]/50'} ${confidence < 0.65 ? 'opacity-30 grayscale' : 'opacity-100'}`}
        >
            {hasThumb ? (
                <img
                    src={`http://localhost:8080/api/media/thumbnail?path=${encodeURIComponent(file.thumbnailPath || '')}`}
                    alt={file.filename}
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover grayscale-[0.05] group-hover:grayscale-0 transition-all duration-700"
                />
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[var(--bg0)] group-hover:bg-[var(--bg3)] transition-colors">
                    <ImageIcon size={20} className="text-[var(--text3)] opacity-50 group-hover:opacity-80" strokeWidth={1.25} />
                    <span className="text-[8px] font-mono text-[var(--text-dead)] group-hover:text-[var(--text3)] truncate w-[80%] text-center uppercase tracking-tight px-1">{file.filename || 'Asset'}</span>
                </div>
            )}
            <div className={`absolute left-0 top-0 bottom-0 w-[2px] transition-all ${confidence >= 0.85 ? 'bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]' : 'bg-transparent'}`} />
        </motion.div>
    )
}
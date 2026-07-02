import { motion } from 'framer-motion'
import { ExternalLink, Folder, Copy, Info } from 'lucide-react'
import type { ContextMenuState } from '../types'

export function ContextMenu({ state, onClose, onOpen, onReveal, onInspect }: { state: ContextMenuState, onClose: () => void, onOpen: (path: string) => void, onReveal: (path: string) => void, onInspect: (file: any) => void }) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.1 }}
            style={{ top: state.y, left: state.x }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 min-w-[160px] py-1 bg-[var(--bg1)] border border-[var(--border0)] rounded-md shadow-2xl origin-top-left"
        >
            <ContextItem label="Open Original" icon={<ExternalLink size={11} />} onClick={() => { onOpen(state.file.path); onClose(); }} />
            <ContextItem label="Reveal in Finder" icon={<Folder size={11} />} onClick={() => { onReveal(state.file.path); onClose(); }} />
            <ContextItem label="Copy Path" icon={<Copy size={11} />} onClick={() => { navigator.clipboard.writeText(state.file.path); onClose(); }} />
            <div className="border-t border-[var(--border0)] my-1" />
            <ContextItem label="Inspect" icon={<Info size={11} />} onClick={() => { onInspect(state.file); onClose(); }} />
        </motion.div>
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
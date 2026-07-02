export function StatusItem({ label }: { label: string }) {
    return (
        <div className="flex items-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-[var(--accent)] opacity-50" />
            <span className="text-[9px] font-mono text-[var(--text3)] tracking-[0.1em]">{label}</span>
        </div>
    )
}

export function StatusBar({ totalImages }: { totalImages: number }) {
    return (
        <footer className="h-[22px] bg-[#071018] border-t border-[#1a2e42] flex items-center px-4 gap-6 z-30 flex-shrink-0">
            <StatusItem label="QDRANT · LOCAL" />
            <StatusItem label="CLIP · ViT-B/32" />
            <div className="ml-auto flex items-center gap-2">
                <span className="text-[9px] font-mono text-[var(--text-dead)] uppercase tracking-widest">Vectors ·</span>
                <span className="text-[9px] font-mono text-[var(--accent)] font-bold">{totalImages}</span>
            </div>
        </footer>
    )
}
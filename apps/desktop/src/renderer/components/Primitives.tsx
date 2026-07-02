import { motion } from 'framer-motion'

export function SectionTitle({ label }: { label: string }) {
    return (
        <div className="text-[10px] font-medium text-[var(--text3)] uppercase tracking-[0.15em] mb-3 font-mono">{label}</div>
    )
}

export function ActivityStat({ label, value, barPct, subtext }: any) {
    return (
        <div className="space-y-1 font-sans">
            <div className="flex justify-between items-baseline">
                <span className="text-[12px] text-[var(--text1)]">{label}</span>
                <span className="text-[17px] font-mono font-medium text-[var(--text0)]">{value}</span>
            </div>
            <div className="h-0.5 w-full bg-[var(--bg0)] rounded-full overflow-hidden mt-1">
                <motion.div initial={{ width: 0 }} animate={{ width: `${barPct}%` }} transition={{ duration: 1 }} className="h-full bg-[var(--accent)]" />
            </div>
            {subtext && <p className="text-[10px] text-[var(--text3)] mt-2 font-mono italic">{subtext}</p>}
        </div>
    )
}

export function HistoryRow({ index, entry, onRerun }: any) {
    return (
        <div onClick={() => onRerun(entry.query)} className="grid grid-cols-[18px_1fr_auto_50px] gap-2 py-1.5 border-b border-[var(--border0)] last:border-0 hover:bg-[var(--bg3)] px-4 transition-colors group cursor-default">
            <span className="text-[10px] font-mono text-[var(--text-dead)] text-right">{index}.</span>
            <span className="text-[12px] text-[var(--text1)] group-hover:text-[var(--text0)] truncate font-sans">"{entry.query}"</span>
            <span className="text-[10px] font-mono text-[var(--accent)] opacity-70 group-hover:opacity-100">{entry.score.toFixed(2)}</span>
            <span className="text-[10px] font-mono text-[var(--text-dead)] text-right">{entry.time}</span>
        </div>
    )
}

export function TipBox({ cmd, desc }: any) {
    return (
        <div className="border-b border-[var(--border0)] pb-3 last:border-0 group cursor-default">
            <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[var(--accent)] font-mono text-[11px]">&gt;</span>
                <span className="text-[11px] font-mono text-[var(--text1)] group-hover:text-[var(--text0)] transition-colors">"{cmd}"</span>
            </div>
            <p className="text-[10px] text-[var(--text3)] pl-3.5 leading-snug font-sans uppercase tracking-tight">{desc}</p>
        </div>
    )
}

export function OnboardingCard({ step, title, desc, icon, onClick }: any) {
    return (
        <button onClick={onClick} className="flex-1 p-8 bg-[var(--bg1)] border border-[var(--border0)] rounded-xl text-left space-y-4 hover:border-[var(--accent)]/40 transition-all shadow-2xl group active:scale-[0.98]">
            <div className="flex justify-between items-start">
                <div className="w-10 h-10 bg-[var(--accent)]/10 rounded flex items-center justify-center text-[var(--accent)] group-hover:bg-[var(--accent)]/20 transition-colors">{icon}</div>
                <span className="text-[10px] font-mono text-[var(--text3)] opacity-20 font-bold">{step}</span>
            </div>
            <div className="space-y-1">
                <h3 className="font-bold text-[var(--text0)] text-sm uppercase tracking-tight font-sans">{title}</h3>
                <p className="text-[11px] text-[var(--text3)] leading-relaxed font-sans">{desc}</p>
            </div>
        </button>
    )
}

// re-export to avoid duplicate imports in views
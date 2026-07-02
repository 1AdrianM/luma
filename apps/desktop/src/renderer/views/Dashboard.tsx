import { motion } from 'framer-motion'
import { SectionTitle, ActivityStat, HistoryRow, TipBox } from '../components/Primitives'
import type { HistoryEntry, Stats } from '../types'

export function Dashboard({ history, stats, onRerun }: { history: HistoryEntry[], stats: Stats, onRerun: (q: string) => void }) {
    return (
        <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-10 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-10">
                <div className="space-y-10">
                    <section>
                        <SectionTitle label="COMMAND HISTORY" />
                        <div className="space-y-0.5 bg-[var(--bg2)] border border-[var(--border0)] rounded overflow-hidden">
                            {history.length > 0 ? history.map((h, i) => (
                                <HistoryRow key={h.id} index={i+1} entry={h} onRerun={onRerun} />
                            )) : <p className="text-[11px] font-mono text-[var(--text3)] italic p-4">Terminal history empty.</p>}
                        </div>
                    </section>
                    <section>
                        <SectionTitle label="LIBRARY ACTIVITY" />
                        <div className="space-y-6 bg-[var(--bg2)] border border-[var(--border0)] rounded p-6">
                            <ActivityStat label="Indexed Assets" value={stats.totalImages} barPct={Math.min((stats.totalImages / 1000) * 100, 100)} />
                            <ActivityStat label="Connected Sources" value={stats.totalFolders} barPct={100} subtext="Neural Root Active" />
                        </div>
                    </section>
                </div>
                <div className="w-[240px] space-y-8">
                    <SectionTitle label="QUERY SYNTAX" />
                    <div className="space-y-4">
                        <TipBox cmd="blue passport photo" desc="Object + Color + Context" />
                        <TipBox cmd="sunset beach with friends" desc="Scene description works best" />
                    </div>
                </div>
            </div>
        </motion.div>
    )
}
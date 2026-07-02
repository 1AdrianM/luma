import { LayoutDashboard, Image as ImageIcon, ShieldAlert, Folder } from 'lucide-react'
import type { Stats } from '../types'
import { LumaIcon } from './LumaIcon'

export function Sidebar({
    view,
    onDashboard,
    onLibrary,
    onDuplicates,
    onPickFolder,
    stats,
    healthUp,
}: {
    view: string
    onDashboard: () => void
    onLibrary: () => void
    onDuplicates: () => void
    onPickFolder: () => void
    stats: Stats
    healthUp: boolean
}) {
    return (
        <aside className="w-[180px] border-r border-[var(--border0)] flex flex-col bg-[var(--bg1)] z-30 flex-shrink-0">
            <div className="h-11 flex items-center px-4 drag" style={{ WebkitAppRegion: 'drag' } as any}>
                <div className="flex items-center gap-2">
                    <LumaIcon />
                    <span className="text-[12px] font-semibold tracking-[0.04em] text-[var(--text0)]">Luma</span>
                </div>
            </div>
            <nav className="mt-1 flex flex-col">
                <SidebarItem icon={<LayoutDashboard size={14} />} label="Dashboard" active={view === 'dashboard'} onClick={onDashboard} />
                <SidebarItem icon={<ImageIcon size={14} />} label="Library" active={view === 'library'} onClick={onLibrary} />
                <SidebarItem icon={<ShieldAlert size={14} />} label="Duplicates" active={view === 'duplicates'} onClick={onDuplicates} />
                <div className="py-2.5 px-4 text-[9px] font-medium text-[var(--text3)] uppercase tracking-[0.06em] mt-3 font-mono">Sources</div>
                <SidebarItem icon={<Folder size={14} />} label="Folders" onClick={onPickFolder} />
            </nav>
            <div className="mt-auto p-4 border-t border-[var(--border0)] space-y-4">
                <div className="space-y-1.5">
                    <div className="text-[9px] font-medium text-[var(--text3)] uppercase tracking-[0.06em] font-mono">Stats</div>
                    <div className="space-y-1">
                        <StatRow label="Assets" value={stats.totalImages} />
                        <StatRow label="Folders" value={stats.totalFolders} />
                    </div>
                </div>
                <div className="flex items-center gap-2 text-[9px] font-medium uppercase text-[var(--text3)] tracking-[0.06em] font-mono">
                    <div className={`w-1.5 h-1.5 rounded-full ${healthUp ? 'bg-[var(--accent)]' : 'bg-red-500'}`} />
                    {healthUp ? 'Engine Ready' : 'Offline'}
                </div>
            </div>
        </aside>
    )
}

export function SidebarItem({ icon, label, active = false, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
    return (
        <button onClick={onClick} className={`w-full flex items-center gap-2.5 px-3 py-1.5 cursor-default transition-all border-l-2 ${active ? 'bg-[var(--accent)]/10 text-[var(--text0)] border-[var(--accent)]' : 'text-[var(--text2)] border-transparent hover:bg-white/5 hover:text-[var(--text1)]'}`}>
            <div className="opacity-80 flex-shrink-0">{icon}</div>
            <span className="text-[12px] font-medium tracking-tight font-sans">{label}</span>
        </button>
    )
}

export function StatRow({ label, value }: any) {
    return (
        <div className="flex justify-between items-baseline text-[10px] font-mono">
            <span className="text-[var(--text3)] uppercase tracking-[0.05em]">{label}</span>
            <span className="text-[var(--text2)] font-bold">{value}</span>
        </div>
    )
}
import { Search, Settings, Loader2 } from 'lucide-react'
import { useRef } from 'react'

export function SearchBar({
    value,
    onChange,
    onSubmit,
    searching,
}: {
    value: string
    onChange: (v: string) => void
    onSubmit: (e?: React.FormEvent) => void
    searching: boolean
}) {
    const ref = useRef<HTMLInputElement>(null)
    return (
        <div className="h-11 border-b border-[var(--border0)] flex items-center px-4 gap-3 bg-[var(--bg1)] z-20 drag" style={{ WebkitAppRegion: 'drag' } as any}>
            <div className="flex-1 max-w-xl no-drag" style={{ WebkitAppRegion: 'no-drag' } as any}>
                <div className={`flex items-center gap-2 h-7 bg-[var(--bg1)] border rounded px-2 transition-all ${searching ? 'border-[var(--accent)]' : 'border-[var(--border0)]'}`}>
                    <Search className="text-[var(--text3)]" size={13} />
                    <form onSubmit={onSubmit} className="flex-1">
                        <input ref={ref} type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search workspace..." className="w-full bg-transparent border-none outline-none text-[11px] text-[var(--text0)] select-text cursor-text" />
                    </form>
                    {!value && <kbd className="font-mono text-[9px] text-[var(--text3)] bg-[var(--bg0)] border border-[var(--border0)] rounded px-1.5 py-0.5 opacity-50">⌘K</kbd>}
                    {searching && <Loader2 size={12} className="text-[var(--accent)] animate-spin" />}
                </div>
            </div>
            <div className="ml-auto no-drag flex items-center gap-2 text-[10px] font-mono text-[var(--text3)] opacity-30 tracking-widest uppercase" style={{ WebkitAppRegion: 'no-drag' } as any}>
                Abyss-Engine
                <button className="p-1.5 hover:bg-[var(--bg3)] rounded ml-2 transition-colors"><Settings size={14} /></button>
            </div>
        </div>
    )
}
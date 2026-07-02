import { motion } from 'framer-motion'
import { Database, Search } from 'lucide-react'
import { OnboardingCard } from '../components/Primitives'

export function Onboarding({ onSelectFolder }: { onSelectFolder: () => void }) {
    return (
        <motion.div key="onboarding" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col items-center justify-center p-12 space-y-12">
            <div className="text-center space-y-2">
                <h1 className="text-4xl font-black tracking-tighter text-[var(--text0)] uppercase italic font-sans">Memory Retrieval</h1>
                <p className="text-[var(--text3)] text-[10px] uppercase tracking-[0.4em] font-bold opacity-60 font-mono">Professional Neural Index v0.1</p>
            </div>
            <div className="grid grid-cols-2 gap-4 w-full max-w-xl">
                <OnboardingCard step="01" title="Connect Library" desc="Map local folders." onClick={onSelectFolder} icon={<Database size={16} />} />
                <OnboardingCard step="02" title="Retrieve" desc="Search using AI context." icon={<Search size={16} />} />
            </div>
        </motion.div>
    )
}
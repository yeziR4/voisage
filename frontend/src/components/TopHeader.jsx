import { ChevronDown, Bell, Wallet } from 'lucide-react'

export default function TopHeader() {
  return (
    <header className="h-16 border-b border-forest-800 flex items-center justify-between px-8 bg-emerald-950/50 backdrop-blur-md sticky top-0 z-20">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 bg-forest-900 border border-forest-800 px-3 py-1.5 rounded-lg cursor-pointer hover:border-lime-accent/50 transition-colors">
          <div className="w-2 h-2 rounded-full bg-lime-accent animate-pulse" />
          <span className="text-xs font-semibold text-slate-300">Voi Mainnet</span>
          <ChevronDown size={14} className="text-slate-500" />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Notifications removed for polish */}
      </div>
    </header>
  )
}

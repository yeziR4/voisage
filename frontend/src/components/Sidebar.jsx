import { 
  LayoutDashboard, ShoppingCart, Droplets, Bot, Bell, 
  MessageSquareCode, FileCode, BarChart, Settings, 
  ShieldCheck, Waves
} from 'lucide-react'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'agent', label: 'Agent Monitor', icon: Bot },
]

export default function Sidebar({ activeTab, setActiveTab, wadStatus }) {
  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[240px] bg-forest-900 border-r border-forest-800 flex flex-col z-50">
      {/* Logo Section */}
      <div className="p-8 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-accent to-emerald-600 flex items-center justify-center neon-lime">
            <Waves size={22} color="#050805" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white leading-none">VoiSage</h1>
            <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider mt-1.5">WAD Peg Intelligence</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-1">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${
                active 
                  ? 'bg-lime-accent/10 text-lime-accent border border-lime-accent/20' 
                  : 'text-slate-500 hover:text-slate-300 hover:bg-forest-800'
              }`}
            >
              <Icon size={18} className={active ? 'text-lime-accent' : 'text-slate-500 group-hover:text-slate-300'} />
              <span className="text-sm font-semibold">{label}</span>
              {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-lime-accent neon-lime" />}
            </button>
          )
        })}
      </nav>

      {/* Footer Widgets */}
      <div className="p-4 space-y-3">
        {/* System Status */}
        <div className="bg-forest-800/50 border border-forest-800 rounded-xl p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck size={14} className="text-lime-accent" />
            <span className="text-[11px] font-bold text-slate-300">System Status</span>
          </div>
          <div className="w-2 h-2 rounded-full bg-lime-accent animate-pulse" />
        </div>

        {/* Mini WAD Price Card */}
        <div className="bg-emerald-950 border border-forest-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Waves size={14} className="text-lime-accent" />
              <span className="text-[10px] font-bold text-slate-500">WAD Price</span>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-mono font-bold text-white">${wadStatus?.price?.toFixed(4) || '0.9962'}</span>
            <span className="text-[10px] font-bold text-red-500">-0.38%</span>
          </div>
          <div className="h-6 mt-2 opacity-50 overflow-hidden">
            {/* Tiny sparkline placeholder */}
            <svg viewBox="0 0 100 20" className="w-full h-full text-lime-accent fill-none stroke-current stroke-2">
              <polyline points="0,15 10,12 20,18 30,10 40,14 50,8 60,16 70,10 80,12 90,6 100,10" />
            </svg>
          </div>
        </div>

        <div className="text-center pt-2">
          <p className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">Powered by</p>
          <div className="flex items-center justify-center gap-1.5 mt-1 opacity-60">
            <Waves size={12} className="text-lime-accent" />
            <span className="text-[10px] font-bold text-slate-300">Voi Network</span>
          </div>
        </div>
      </div>
    </aside>
  )
}

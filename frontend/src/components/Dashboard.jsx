import { 
  TrendingUp, TrendingDown, Target, Activity, 
  Layers, Waves, ChevronRight, AlertCircle, CheckCircle, Info,
  RefreshCw, BarChart3, Bot
} from 'lucide-react'
import PriceChart from './PriceChart'
import PegGauge from './PegGauge'
import LiquidityPools from './LiquidityPools'

// Sub-components helpers
const ShieldCheck = (props) => <Activity {...props} />
const BotIconComponent = (props) => <Bot {...props} />

export default function Dashboard({ wadStatus, pools, history, alerts, loading, walletBalance, agentImpact }) {
  const price = wadStatus?.price || 0.9962
  const deviation = wadStatus?.deviation_pct || -0.38
  const totalTVL = "4.70M"
  const volume24h = "528K"
  
  return (
    <div className="space-y-8 pb-12">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">WAD Peg Intelligence</h1>
          <p className="text-slate-500 text-sm mt-1.5 font-medium">Real-time monitoring • AI-powered insights • Autonomous rebalancing</p>
        </div>
        <div className="flex items-center gap-3">
           <div className="flex items-center gap-2 bg-emerald-950 border border-forest-800 px-3.5 py-2 rounded-xl">
              <div className="w-1.5 h-1.5 rounded-full bg-lime-accent animate-pulse" />
              <span className="text-[11px] font-bold text-lime-accent uppercase tracking-widest">Live</span>
              <span className="text-[11px] font-mono font-medium text-slate-500">{new Date().toISOString().substring(11, 19)} UTC</span>
           </div>
        </div>
      </div>

      {/* Top row: 6 KPI cards */}
      <div className="grid grid-cols-6 gap-4">
        {[
          { label: 'WAD Price', value: `$${price.toFixed(4)}`, change: '-0.38%', icon: Target, isRed: true },
          { label: 'Peg Deviation', value: `${deviation >= 0 ? '+' : ''}${deviation.toFixed(2)}%`, sub: 'Within Tolerance', icon: ShieldCheck, color: 'text-lime-accent' },
          { label: 'Verified ARC-200 Assets', value: `${walletBalance.toFixed(2)} WAD`, change: 'On-chain', icon: CheckCircle, isGreen: true },
          { label: 'Total TVL', value: `$${totalTVL}`, change: '+6.25%', icon: Layers, isGreen: true },
          { label: 'Stability Contribution', value: `${(agentImpact?.total_peg_support || 0).toFixed(3)} WAD`, change: 'Supported', icon: Target, isGreen: true },
          { label: 'Agent Status', value: 'Active', sub: 'All Systems Go', icon: BotIconComponent, statusColor: 'bg-lime-accent' },
        ].map((kpi, idx) => (
          <div key={idx} className="glass-card p-4 space-y-3 min-w-0">
             <div className="flex items-center justify-between gap-2">
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest truncate">{kpi.label}</span>
                <div className={`p-1.5 rounded-lg shrink-0 ${kpi.statusColor ? 'bg-forest-800' : 'bg-emerald-950'}`}>
                   {kpi.icon && <kpi.icon size={12} className={kpi.color || 'text-lime-accent'} />}
                </div>
             </div>
             <div className="flex flex-col min-w-0">
                <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                   <span className="text-lg font-mono font-black text-white truncate">{kpi.value}</span>
                   {kpi.change && (
                     <span className={`text-[9px] font-bold shrink-0 ${kpi.isRed ? 'text-red-500' : 'text-lime-accent'}`}>{kpi.change}</span>
                   )}
                </div>
                {kpi.sub && (
                   <span className="text-[9px] text-slate-500 font-bold mt-0.5 uppercase tracking-wide truncate">{kpi.sub}</span>
                )}
             </div>
             {idx < 5 && (
                <div className="h-4 w-full opacity-40">
                   <svg viewBox="0 0 100 20" className={`w-full h-full fill-none stroke-current stroke-2 ${kpi.isRed ? 'text-red-500' : 'text-lime-accent'}`}>
                      <polyline points="0,15 10,12 20,18 30,10 40,14 50,8 60,16 70,10 80,12 90,6 100,10" />
                   </svg>
                </div>
             )}
             {kpi.label === 'Agent Status' && (
                <div className="flex items-center justify-center -mt-2 animate-float">
                   <Bot size={48} className="text-lime-accent/40" />
                </div>
             )}
          </div>
        ))}
      </div>

      {/* Middle row: Chart + Gauge */}
      <div className="grid grid-cols-[1.6fr_1fr] gap-6">
         <PriceChart history={history} loading={loading} />
         <PegGauge deviation={deviation} />
      </div>

      {/* Bottom row: Actions + Alerts */}
      <div className="grid grid-cols-2 gap-6">
         <div className="glass-card flex flex-col">
            <div className="p-6 border-b border-forest-800 flex items-center justify-between">
               <h3 className="text-sm font-bold text-white">Recent Agent Actions</h3>
               <ChevronRight size={16} className="text-slate-500" />
            </div>
            <div className="p-4 flex-1 space-y-4">
               {agentImpact?.activity_feed?.length > 0 ? (
                 agentImpact.activity_feed.map((actionText, i) => (
                   <div key={i} className="flex gap-4 group cursor-pointer">
                      <div className="w-8 h-8 rounded-full bg-forest-800 flex items-center justify-center shrink-0 text-emerald-500">
                         <ShieldCheck size={14} />
                      </div>
                      <div className="flex-1 flex flex-col gap-1 justify-center">
                         <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-200">{actionText}</span>
                            <span className="text-[10px] font-bold bg-forest-800 px-2 py-0.5 rounded text-slate-500 uppercase tracking-widest group-hover:text-lime-accent transition-colors">Success</span>
                         </div>
                      </div>
                   </div>
                 ))
               ) : (
                 <div className="flex items-center justify-center h-full text-slate-500 text-xs font-medium italic">
                   No recent actions
                 </div>
               )}
            </div>
            <button className="p-4 text-left text-[11px] font-bold text-lime-accent uppercase tracking-widest hover:bg-forest-800/50 transition-colors border-t border-forest-800">
               View all actions →
            </button>
         </div>

         <div className="glass-card flex flex-col">
            <div className="p-6 border-b border-forest-800 flex items-center justify-between">
               <h3 className="text-sm font-bold text-white">Alerts & Notifications</h3>
               <ChevronRight size={16} className="text-slate-500" />
            </div>
            <div className="p-4 flex-1 space-y-4">
               {alerts.map((alert, i) => (
                 <div key={i} className="flex gap-4">
                    <div className={`w-8 h-8 rounded-lg bg-forest-800 flex items-center justify-center shrink-0 ${alert.severity === 'high' ? 'text-yellow-500' : 'text-emerald-500'}`}>
                       <AlertCircle size={14} />
                    </div>
                    <div className="flex-1">
                       <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-200">{alert.title}</span>
                          <span className="text-[10px] text-slate-500 font-bold">2m ago</span>
                       </div>
                       <p className="text-[10px] text-slate-600 mt-0.5 font-medium">{alert.message}</p>
                    </div>
                 </div>
               ))}
            </div>
            <button className="p-4 text-left text-[11px] font-bold text-lime-accent uppercase tracking-widest hover:bg-forest-800/50 transition-colors border-t border-forest-800">
               View all alerts →
            </button>
         </div>
      </div>
    </div>
  )
}

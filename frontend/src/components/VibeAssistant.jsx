import { useState, useRef, useEffect } from 'react'
import { 
  Zap, Copy, Play, RefreshCw, Send, 
  Terminal, ShieldCheck, Activity, ChevronRight, Bot
} from 'lucide-react'

export default function VibeAssistant({ apiBase, currentPrice }) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [strategyStatus, setStrategyStatus] = useState('active')
  const [execResult, setExecResult] = useState(null)
  const [yieldAlert, setYieldAlert] = useState(null)
  const [initializedAddress, setInitializedAddress] = useState(null)
  const [initLoading, setInitLoading] = useState(false)
  
  const [parsedStrategy, setParsedStrategy] = useState({
    action: "buy",
    token: "WAD",
    amount: "100",
    condition: {
      type: "price_below",
      value: "0.99"
    },
    asset_id: 3334160924
  })

  const handleParse = async () => {
    if (!input) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/agent/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: input })
      });
      const data = await res.json();
      if (data.success && data.intent) {
        setParsedStrategy(data.intent);
        setInput('');
      }
    } catch (err) {
      console.error('Failed to parse command', err);
    } finally {
      setLoading(false);
    }
  }

  const handleExecute = async () => {
    setExecuting(true)
    setYieldAlert(null)
    try {
      const res = await fetch(`${apiBase}/agent/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsedStrategy)
      })
      const data = await res.json()
      setExecResult(data.execution_result)
      if (data.yield_alert) {
        setYieldAlert(data.yield_alert)
      }
    } catch (err) {
      console.error('Execution failed', err)
      setExecResult({ status: 'error', message: 'Connection to Executioner failed' })
    } finally {
      setExecuting(false)
    }
  }

  const handleInitialize = async () => {
    setInitLoading(true)
    try {
      const res = await fetch(`${apiBase}/wallet/init`, { method: 'POST' })
      const data = await res.json()
      if (data.status === 'success') {
        setInitializedAddress(data.address)
      }
    } catch (err) {
      console.error('Initialization failed', err)
    } finally {
      setInitLoading(false)
    }
  }

  return (
    <aside className="fixed right-0 top-0 bottom-0 w-[360px] bg-forest-900 border-l border-forest-800 flex flex-col z-50">
      {/* Header */}
      <div className="p-6 border-b border-forest-800 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            Vibe Assistant
          </h2>
          <div className="bg-lime-accent/10 border border-lime-accent/20 px-2 py-0.5 rounded text-[10px] text-lime-accent uppercase tracking-widest font-bold">
            AI-Powered
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-1 font-medium">AI-Powered Trading Interface</p>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-8 custom-scrollbar">
        
        {/* Initialize Agent Section */}
        {!initializedAddress ? (
          <div className="bg-forest-800/40 border border-forest-800 rounded-xl p-5 text-center space-y-3">
             <Bot size={32} className="mx-auto text-slate-500 mb-2" />
             <h3 className="text-sm font-bold text-white">Agent Not Initialized</h3>
             <p className="text-[10px] text-slate-400">Generate a secure Session Burner wallet to begin autonomous operations.</p>
             <button 
               onClick={handleInitialize}
               disabled={initLoading}
               className="w-full mt-2 bg-lime-accent text-emerald-950 text-xs font-black py-2.5 rounded uppercase tracking-wider hover:bg-lime-accent/80 transition-all shadow-[0_0_15px_rgba(180,255,57,0.3)] disabled:opacity-50"
             >
               {initLoading ? <RefreshCw size={14} className="mx-auto animate-spin" /> : 'Initialize Agent'}
             </button>
          </div>
        ) : (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
             <div className="flex items-center gap-2 text-emerald-500 mb-2">
               <ShieldCheck size={14} fill="currentColor" />
               <span className="text-[10px] font-black uppercase tracking-widest">Agent Initialized!</span>
             </div>
             <p className="text-[10px] text-slate-200 font-bold leading-relaxed">
               Send VOI to <span className="font-mono text-lime-accent bg-emerald-950 px-1 py-0.5 rounded select-all break-all">{initializedAddress}</span> to start autonomous peg support.
             </p>
          </div>
        )}

        {/* Yield Chaser Alert - New */}
        {yieldAlert && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 animate-pulse-slow">
            <div className="flex items-center gap-2 text-yellow-500 mb-2">
              <Zap size={14} fill="currentColor" />
              <span className="text-[10px] font-black uppercase tracking-widest">{yieldAlert.opportunity}</span>
            </div>
            <p className="text-[10px] text-slate-200 font-bold leading-relaxed">{yieldAlert.message}</p>
            <button className="mt-3 w-full bg-yellow-500 text-emerald-950 text-[9px] font-black py-1.5 rounded uppercase tracking-wider hover:bg-yellow-400 transition-colors">
              Deposit WAD Now
            </button>
          </div>
        )}

        {/* Bot Avatar Section - Scaled Down */}
        <div className="relative flex flex-col items-center py-4">
          <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
            <div className="w-32 h-32 rounded-full border border-lime-accent animate-pulse" />
          </div>
          
          <div className="w-28 h-28 relative flex items-center justify-center">
             <div className="w-24 h-24 bg-emerald-950 rounded-full border-2 border-lime-accent/30 flex items-center justify-center neon-lime overflow-hidden relative group">
                <div className="absolute inset-0 bg-gradient-to-t from-lime-accent/10 to-transparent" />
                <div className="flex gap-3 z-10">
                  <div className="w-2.5 h-2.5 bg-lime-accent rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2.5 h-2.5 bg-lime-accent rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
                <div className="absolute bottom-4 w-8 h-0.5 bg-lime-accent/50 rounded-full" />
             </div>
          </div>
          
          <div className="mt-6 bg-forest-800/80 border border-forest-800 px-4 py-2.5 rounded-xl flex flex-col gap-1.5 shadow-2xl w-full">
             <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-lime-accent uppercase tracking-widest">Active Intent</span>
                <span className="text-[9px] text-slate-500 font-bold">12:43 PM ✓</span>
             </div>
             <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-lime-accent" />
                <span className="text-xs font-semibold text-slate-200">Buy 100 WAD if price is below $0.99</span>
             </div>
          </div>
        </div>

        {/* Execution Result - New */}
        {execResult && (
          <div className={`border rounded-xl p-4 animate-slide-up ${execResult.status === 'success' ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-500/10 border-slate-500/30'}`}>
            <div className="flex items-center gap-2 mb-2">
              {execResult.status === 'success' ? <ShieldCheck size={14} className="text-emerald-500" /> : <Terminal size={14} className="text-slate-500" />}
              <span className={`text-[10px] font-black uppercase tracking-widest ${execResult.status === 'success' ? 'text-emerald-500' : 'text-slate-400'}`}>
                {execResult.status}
              </span>
            </div>
            <p className="text-[10px] text-slate-300 font-medium leading-relaxed">{execResult.message}</p>
            {execResult.txid && (
              <div className="mt-2 text-[8px] font-mono text-slate-500 truncate">TXID: {execResult.txid}</div>
            )}
          </div>
        )}

        {/* Parsed Strategy Code Block */}
        <div className="space-y-3 animate-slide-up">
           <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Parsed Strategy</h3>
              <button className="text-slate-600 hover:text-white transition-colors">
                <Copy size={12} />
              </button>
           </div>
           
           <div className="bg-emerald-950 border border-forest-800 rounded-xl p-4 font-mono text-xs relative overflow-hidden">
              <div className="absolute top-0 left-0 w-0.5 h-full bg-lime-accent opacity-30" />
              <pre className="text-lime-accent/80 leading-relaxed overflow-x-auto">
{JSON.stringify(parsedStrategy, null, 2)}
              </pre>
           </div>
        </div>

        {/* Strategy Status Widget */}
        <div className="bg-forest-800/20 border border-forest-800 rounded-xl p-5 space-y-4">
           <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                 <span className="text-xs font-bold text-slate-300">Strategy Status</span>
                 <span className="text-[10px] text-slate-500 font-medium italic">Monitoring price...</span>
              </div>
              <div className="flex items-center gap-2 bg-lime-accent/10 border border-lime-accent/20 px-2 rounded-full">
                 <div className={`w-1 h-1 rounded-full bg-lime-accent ${executing ? 'animate-ping' : 'animate-pulse'}`} />
                 <span className="text-[9px] font-bold text-lime-accent uppercase">{executing ? 'Executing' : 'Active'}</span>
              </div>
           </div>
           
           <button 
              onClick={handleExecute}
              disabled={executing}
              className={`w-full btn-primary flex items-center justify-center gap-2 py-3 rounded-lg shadow-lg text-xs ${executing ? 'opacity-50 cursor-not-allowed' : ''}`}
           >
              {executing ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
              {executing ? 'Executing Transaction...' : 'Execute Strategy Now'}
           </button>
        </div>
      </div>

      {/* Input Section - Pinned to bottom */}
      <div className="p-6 bg-forest-900 border-t border-forest-800 shrink-0">
        <div className="relative group">
          <input 
            type="text" 
            placeholder="Type your strategy..." 
            className="w-full bg-emerald-950 border border-forest-800 focus:border-lime-accent/40 rounded-lg py-3 px-4 text-xs text-white placeholder-slate-600 outline-none transition-all pr-12"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button 
            onClick={handleParse}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md bg-lime-accent flex items-center justify-center text-emerald-950 hover:bg-lime-accent/80 transition-all shadow-lg"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </aside>
  )
}

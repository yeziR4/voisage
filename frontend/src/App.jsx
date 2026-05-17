import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import AgentStatus from './components/AgentStatus'
import VibeAssistant from './components/VibeAssistant'
import TopHeader from './components/TopHeader'

const API_BASE = 'http://localhost:8000'

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [wadStatus, setWadStatus] = useState(null)
  const [pools, setPools] = useState([])
  const [alerts, setAlerts] = useState([])
  const [agentState, setAgentState] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [walletBalance, setWalletBalance] = useState(0)
  const [agentImpact, setAgentImpact] = useState({ total_peg_support: 0, activity_feed: [] })

  const fetchAll = async () => {
    try {
      const [statusRes, poolsRes, alertsRes, agentRes, histRes, balanceRes, impactRes] = await Promise.all([
        fetch(`${API_BASE}/wad/status`),
        fetch(`${API_BASE}/wad/pools`),
        fetch(`${API_BASE}/agent/alerts?limit=30`),
        fetch(`${API_BASE}/agent/state`),
        fetch(`${API_BASE}/wad/history?limit=60`),
        fetch(`${API_BASE}/wallet/balance`),
        fetch(`${API_BASE}/agent/impact`),
      ])
      if (statusRes.ok) setWadStatus(await statusRes.json())
      if (poolsRes.ok) setPools(await poolsRes.json())
      if (alertsRes.ok) setAlerts(await alertsRes.json())
      if (agentRes.ok) setAgentState(await agentRes.json())
      if (histRes.ok) setHistory(await histRes.json())
      if (balanceRes.ok) {
        const balData = await balanceRes.json();
        setWalletBalance(balData.balance);
      }
      if (impactRes.ok) setAgentImpact(await impactRes.json())
      setLastUpdate(new Date())
    } catch (err) {
      console.warn('API unreachable — using mock data', err)
      injectMockData()
    } finally {
      setLoading(false)
    }
  }

  const injectMockData = () => {
    const price = 0.9962 + Math.random() * 0.001
    setWadStatus({
      price,
      peg_target: 1.0,
      deviation_pct: ((price - 1) / 1) * 100,
      deviation_abs: price - 1,
      is_depegged: Math.abs(price - 1) > 0.01,
      direction: price < 1 ? 'below_peg' : price > 1 ? 'above_peg' : 'on_peg',
      timestamp: new Date().toISOString(),
      asa_id: 47138068,
      total_supply: 50000000,
      circulating_supply: 38200000,
    })
    const now = Date.now()
    const hist = []
    let p = 0.9996
    for (let i = 60; i >= 0; i--) {
      p = Math.max(0.996, Math.min(1.003, p + (Math.random() - 0.5) * 0.001))
      hist.push({ timestamp: new Date(now - i * 60000).toISOString(), price: +p.toFixed(6), volume: Math.round(15000 + Math.random() * 100000) })
    }
    setHistory(hist)
    setPools([
      { pool_id: 'NOMADEX-VOI-WAD', dex_name: 'Nomadex', pair: 'WAD / VOI', tvl_usd: 2115000, volume_24h: 156000, wad_price: price, liquidity_wad: 100000, liquidity_voi: 100000, fee_tier: 0.003, last_updated: new Date().toISOString() },
      { pool_id: 'WAD-VOI', dex_name: 'Humble DEX', pair: 'WAD / VOI', tvl_usd: 1240000, volume_24h: 88000, wad_price: price, liquidity_wad: 1050000, liquidity_voi: 1350000, fee_tier: 0.003, last_updated: new Date().toISOString() },
      { pool_id: 'WAD-USDC', dex_name: 'Humble V2', pair: 'WAD / USDC.e', tvl_usd: 1345000, volume_24h: 124000, wad_price: price, liquidity_wad: 650000, liquidity_voi: 650000, fee_tier: 0.001, last_updated: new Date().toISOString() },
    ])
    setAlerts([
      { id: 'a1', severity: 'high', title: 'Peg deviation warning', message: 'WAD price below target range', deviation_pct: -0.38, wad_price: price, timestamp: new Date(Date.now() - 120000).toISOString(), resolved: false },
      { id: 'a2', severity: 'medium', title: 'High volatility detected', message: 'Price fluctuation increased', deviation_pct: -0.38, wad_price: price, timestamp: new Date(Date.now() - 300000).toISOString(), resolved: false },
      { id: 'a3', severity: 'info', title: 'Liquidity imbalance', message: 'Pool utilization above 75%', deviation_pct: -0.38, wad_price: price, timestamp: new Date(Date.now() - 480000).toISOString(), resolved: true },
    ])
    setAgentState({ status: 'running', uptime_seconds: 14520, total_polls: 484, total_alerts: 7, last_poll: new Date().toISOString(), current_price: price, peg_deviation_pct: -0.38 })
    setAgentImpact({ total_peg_support: 0, activity_feed: [] })
    setLastUpdate(new Date())
  }

  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 15000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex h-screen bg-emerald-950 grid-bg overflow-hidden font-sans">
      {/* Sidebar - Fixed Left */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} wadStatus={wadStatus} />

      {/* Center Section - Scrollable */}
      <div className="flex-1 flex flex-col min-w-0" style={{ paddingLeft: '240px', paddingRight: '360px' }}>
        <TopHeader />
        <main className="flex-1 overflow-y-auto p-8 animate-fade-in custom-scrollbar">
          {activeTab === 'dashboard' && (
            <Dashboard wadStatus={wadStatus} pools={pools} history={history} alerts={alerts} loading={loading} walletBalance={walletBalance} agentImpact={agentImpact} />
          )}
          {activeTab === 'agent' && (
            <AgentStatus agentState={agentState} alerts={alerts} loading={loading} />
          )}
          {!['dashboard', 'agent'].includes(activeTab) && (
            <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-40">
              <div className="w-16 h-16 rounded-full border-2 border-lime-accent border-dashed animate-spin [animation-duration:8s]" />
              <div className="text-center">
                <h3 className="text-xl font-bold text-white uppercase tracking-widest">{activeTab} View</h3>
                <p className="text-sm text-slate-500 font-medium">This module is currently being optimized for Voi Network.</p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Vibe Assistant - Fixed Right */}
      <VibeAssistant apiBase={API_BASE} currentPrice={wadStatus?.price} />
    </div>
  )
}

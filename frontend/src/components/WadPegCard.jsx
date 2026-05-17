import { Shield, AlertTriangle, TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react'

export default function WadPegCard({ wadStatus, loading }) {
  const price = wadStatus?.price ?? 1.0
  const peg = wadStatus?.peg_target ?? 1.0
  const devPct = wadStatus?.deviation_pct ?? 0
  const isDepegged = wadStatus?.is_depegged ?? false
  const direction = wadStatus?.direction ?? 'on_peg'

  const statusConfig = {
    on_peg: { label: 'ON PEG', color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)', icon: Shield, glowClass: 'neon-green' },
    below_peg: { label: 'BELOW PEG', color: '#ef4444', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.3)', icon: TrendingDown, glowClass: 'neon-red' },
    above_peg: { label: 'ABOVE PEG', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)', icon: TrendingUp, glowClass: '' },
  }

  const cfg = statusConfig[direction] || statusConfig.on_peg
  const Icon = cfg.icon

  // Gauge: 0 = on peg, 100% = 5% deviation
  const maxDev = 5
  const gaugeVal = Math.min(Math.abs(devPct) / maxDev * 100, 100)
  const gaugeColor = gaugeVal > 60 ? '#ef4444' : gaugeVal > 30 ? '#f59e0b' : '#10b981'

  return (
    <div className={`glass-card`} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '700', marginBottom: '4px' }}>
            WAD Stablecoin
          </div>
          <h2 style={{ fontSize: '15px', color: '#94a3b8', fontWeight: '600', margin: 0 }}>Peg Status</h2>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '7px',
          background: cfg.bg, border: `1px solid ${cfg.border}`,
          borderRadius: '20px', padding: '5px 12px',
        }}>
          <Icon size={13} color={cfg.color} />
          <span style={{ fontSize: '11px', color: cfg.color, fontWeight: '800', letterSpacing: '0.05em' }}>{cfg.label}</span>
        </div>
      </div>

      {/* Price display */}
      <div style={{ textAlign: 'center', padding: '16px 0' }}>
        <div style={{ fontSize: '11px', color: '#475569', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Current Price</div>
        <div style={{ fontSize: '52px', fontWeight: '900', lineHeight: 1, letterSpacing: '-2px', color: loading ? '#334155' : cfg.color }} className="mono-value">
          ${loading ? '-.----' : price.toFixed(4)}
        </div>
        <div style={{ fontSize: '14px', color: '#475569', marginTop: '8px' }}>
          Target: <span style={{ color: '#94a3b8', fontWeight: '700' }}>$1.0000</span>
        </div>
      </div>

      {/* Deviation gauge */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>Peg Deviation</span>
          <span style={{ fontSize: '12px', fontWeight: '800', color: cfg.color }} className="mono-value">
            {devPct >= 0 ? '+' : ''}{(devPct).toFixed(4)}%
          </span>
        </div>
        <div style={{ height: '6px', background: '#1e2330', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${Math.max(gaugeVal, 1)}%`,
            background: `linear-gradient(90deg, ${gaugeColor}80, ${gaugeColor})`,
            borderRadius: '3px',
            transition: 'width 0.8s ease, background 0.3s ease',
            boxShadow: `0 0 8px ${gaugeColor}60`,
          }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '9px', color: '#334155' }}>
          <span>0%</span><span>Alert: 1%</span><span>5%</span>
        </div>
      </div>

      {/* Alert threshold indicator */}
      <div style={{
        background: isDepegged ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.08)',
        border: `1px solid ${isDepegged ? 'rgba(239,68,68,0.25)' : 'rgba(16,185,129,0.25)'}`,
        borderRadius: '10px', padding: '11px 14px',
        display: 'flex', alignItems: 'center', gap: '10px',
      }}>
        {isDepegged
          ? <AlertTriangle size={16} color="#ef4444" />
          : <Shield size={16} color="#10b981" />
        }
        <div>
          <div style={{ fontSize: '12px', fontWeight: '700', color: isDepegged ? '#ef4444' : '#10b981' }}>
            {isDepegged ? '⚠️ Rebalance Alert Triggered' : '✅ Peg Healthy'}
          </div>
          <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px' }}>
            {isDepegged
              ? `${Math.abs(devPct).toFixed(3)}% deviation exceeds 1% threshold`
              : 'Within ±1% peg tolerance band'
            }
          </div>
        </div>
      </div>

      {/* ASA info */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {[
          ['ASA ID', wadStatus?.asa_id ?? '47138068'],
          ['Network', 'Voi Mainnet'],
          ['Total Supply', `${((wadStatus?.total_supply ?? 50e6) / 1e6).toFixed(0)}M`],
          ['Circulating', `${((wadStatus?.circulating_supply ?? 38.2e6) / 1e6).toFixed(1)}M`],
        ].map(([k, v]) => (
          <div key={k} style={{ background: 'rgba(15,17,23,0.6)', borderRadius: '8px', padding: '8px 10px' }}>
            <div style={{ fontSize: '9px', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k}</div>
            <div style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '700', marginTop: '2px' }} className="mono-value">{v}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

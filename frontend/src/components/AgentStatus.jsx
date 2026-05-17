import { Bot, AlertTriangle, CheckCircle, Clock, Zap, BarChart2, Activity } from 'lucide-react'

const SEVERITY_CONFIG = {
  critical: { label: 'CRITICAL', color: '#ef4444', cls: 'alert-critical' },
  high:     { label: 'HIGH',     color: '#f59e0b', cls: 'alert-high' },
  medium:   { label: 'MEDIUM',   color: '#7c3aed', cls: 'alert-medium' },
  low:      { label: 'LOW',      color: '#06b6d4', cls: 'alert-low' },
  info:     { label: 'INFO',     color: '#64748b', cls: 'alert-info' },
}

function timeAgo(ts) {
  if (!ts) return ''
  const d = Math.floor((Date.now() - new Date(ts).getTime()) / 1000)
  if (d < 60) return `${d}s ago`
  if (d < 3600) return `${Math.floor(d / 60)}m ago`
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`
  return `${Math.floor(d / 86400)}d ago`
}

function formatUptime(s) {
  if (!s) return '--'
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export default function AgentStatus({ agentState, alerts, loading }) {
  const active = (alerts || []).filter(a => !a.resolved).length

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: '800', marginBottom: '4px' }}>
          <span className="gradient-text">Agent</span>{' '}
          <span style={{ color: '#475569' }}>Monitor</span>
        </h1>
        <p style={{ color: '#64748b', fontSize: '14px' }}>Real-time WAD monitoring agent status and alert feed</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '20px' }}>
        {[
          { label: 'Status', value: agentState?.status?.toUpperCase() ?? 'OFFLINE', icon: Activity, color: agentState?.status === 'running' ? '#10b981' : '#ef4444' },
          { label: 'Uptime', value: formatUptime(agentState?.uptime_seconds), icon: Clock, color: '#06b6d4' },
          { label: 'Total Polls', value: agentState?.total_polls ?? '--', icon: BarChart2, color: '#7c3aed' },
          { label: 'Total Alerts', value: agentState?.total_alerts ?? '--', icon: Zap, color: '#f59e0b' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="glass-card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={16} color={color} />
              </div>
              <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '700' }}>{label}</span>
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color }} className="mono-value">{loading ? '--' : value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '18px' }}>
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '18px' }}>
            <Bot size={16} color="#7c3aed" />
            <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#94a3b8', margin: 0 }}>Agent Config</h3>
          </div>
          {[
            ['Poll Interval', '30s'],
            ['Alert Threshold', '±1.00%'],
            ['WAD ID', '47138068'],
            ['Peg Target', '$1.0000'],
            ['Network', 'Voi Mainnet'],
            ['Active Alerts', active],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid rgba(30,35,48,0.8)' }}>
              <span style={{ fontSize: '12px', color: '#475569' }}>{k}</span>
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#94a3b8' }} className="mono-value">{v}</span>
            </div>
          ))}
          <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '8px', padding: '10px 12px' }}>
            <span className="status-dot online" />
            <span style={{ fontSize: '12px', color: '#10b981', fontWeight: '700' }}>Agent Running</span>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={16} color="#f59e0b" />
              <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#94a3b8', margin: 0 }}>Depeg Alert Feed</h3>
            </div>
            {active > 0 && (
              <span style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '2px 10px', fontSize: '11px', color: '#ef4444', fontWeight: '800' }}>
                {active} ACTIVE
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto' }}>
            {loading ? (
              <div style={{ textAlign: 'center', color: '#334155', padding: '30px', fontSize: '14px' }}>Loading alerts...</div>
            ) : !alerts?.length ? (
              <div style={{ textAlign: 'center', color: '#334155', padding: '40px' }}>
                <CheckCircle size={32} color="#10b981" style={{ margin: '0 auto 10px', display: 'block' }} />
                No alerts — WAD peg is healthy!
              </div>
            ) : [...alerts].reverse().map(alert => {
              const cfg = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.info
              return (
                <div key={alert.id} className={cfg.cls} style={{ borderRadius: '10px', padding: '12px 14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ background: `${cfg.color}20`, color: cfg.color, borderRadius: '4px', padding: '2px 7px', fontSize: '9px', fontWeight: '800', letterSpacing: '0.08em' }}>{cfg.label}</span>
                      {alert.resolved && <span style={{ fontSize: '10px', color: '#475569' }}>✓ Resolved</span>}
                    </div>
                    <span style={{ fontSize: '10px', color: '#475569' }}>{timeAgo(alert.timestamp)}</span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#e2e8f0', marginBottom: '3px' }}>{alert.title}</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>{alert.message}</div>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '7px' }}>
                    <span style={{ fontSize: '11px', color: '#475569' }}>WAD: <span style={{ color: cfg.color, fontWeight: '700' }} className="mono-value">${alert.wad_price?.toFixed(4)}</span></span>
                    <span style={{ fontSize: '11px', color: '#475569' }}>Dev: <span style={{ color: cfg.color, fontWeight: '700' }} className="mono-value">{alert.deviation_pct >= 0 ? '+' : ''}{alert.deviation_pct?.toFixed(3)}%</span></span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

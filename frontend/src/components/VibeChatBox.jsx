import { useState, useRef, useEffect } from 'react'
import { MessageSquareCode, Send, Zap, Code, RefreshCw, ChevronRight } from 'lucide-react'

const EXAMPLE_COMMANDS = [
  'Buy 100 WAD if price is below $0.99',
  'Sell 50 WAD if price is above $1.01',
  'Swap 1000 VOI for WAD',
  'Opt-in to WAD',
  'Monitor WAD price',
  'Check WAD balance',
]

export default function VibeChatBox({ apiBase, currentPrice }) {
  const [messages, setMessages] = useState([
    {
      id: 'init',
      role: 'agent',
      text: '👋 Welcome to VoiSage Vibe Chat! I can translate natural language into Voi Network transactions.\n\nTry: "Buy 100 WAD if price is below $0.99"',
      ts: new Date(),
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendCommand = async (cmd) => {
    const trimmed = cmd.trim()
    if (!trimmed || loading) return

    const userMsg = { id: Date.now(), role: 'user', text: trimmed, ts: new Date() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch(`${apiBase}/agent/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: trimmed }),
      })
      const data = await res.json()
      const agentMsg = { id: Date.now() + 1, role: 'agent', text: data.message, intent: data.intent, tx: data.unsigned_tx, ts: new Date() }
      setMessages(prev => [...prev, agentMsg])
    } catch {
      // Fallback mock parse for demo
      const mockIntent = parseMock(trimmed)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'agent',
        text: `✅ Command parsed (demo mode) with ${(mockIntent.confidence * 100).toFixed(0)}% confidence.`,
        intent: mockIntent,
        tx: mockIntent.tx_skeleton,
        ts: new Date(),
      }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendCommand(input)
    }
  }

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: '800', marginBottom: '4px' }}>
          <span className="gradient-text">Vibe</span>{' '}
          <span style={{ color: '#475569' }}>Chat Interface</span>
        </h1>
        <p style={{ color: '#64748b', fontSize: '14px' }}>
          Type natural language commands → get structured Voi transactions
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '18px' }}>
        {/* Chat window */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '600px' }}>
          {/* Header */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(124,58,237,0.12)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #7c3aed, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MessageSquareCode size={16} color="white" />
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '700', color: '#e2e8f0' }}>VoiSage NLP Engine</div>
              <div style={{ fontSize: '10px', color: '#475569' }}>
                WAD @ <span style={{ color: currentPrice >= 1 ? '#10b981' : '#ef4444', fontWeight: '700' }} className="mono-value">
                  ${currentPrice?.toFixed(4) ?? '-.----'}
                </span>
              </div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="status-dot online" />
              <span style={{ fontSize: '11px', color: '#10b981', fontWeight: '600' }}>Ready</span>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {messages.map(msg => (
              <div key={msg.id} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', gap: '8px' }}>
                {msg.role === 'agent' && (
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'linear-gradient(135deg, #7c3aed, #06b6d4)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '2px' }}>
                    <Zap size={12} color="white" />
                  </div>
                )}
                <div style={{ maxWidth: '85%' }}>
                  <div style={{
                    padding: '11px 14px',
                    borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                    background: msg.role === 'user' ? 'rgba(124,58,237,0.25)' : 'rgba(15,17,23,0.8)',
                    border: msg.role === 'user' ? '1px solid rgba(124,58,237,0.4)' : '1px solid rgba(30,35,48,0.8)',
                    fontSize: '13px',
                    color: '#e2e8f0',
                    lineHeight: '1.5',
                    whiteSpace: 'pre-wrap',
                  }}>
                    {msg.text}
                  </div>

                  {/* Intent card */}
                  {msg.intent && msg.role === 'agent' && (
                    <div style={{ marginTop: '8px', background: 'rgba(10,11,15,0.9)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: '10px', padding: '12px', fontSize: '11px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '8px', color: '#7c3aed', fontWeight: '700' }}>
                        <Code size={11} />
                        Parsed Intent
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                        {[
                          ['Action', msg.intent.action],
                          ['Asset', msg.intent.asset],
                          ['Amount', msg.intent.amount ? msg.intent.amount.toLocaleString() : 'n/a'],
                          ['Condition', msg.intent.condition_type || 'none'],
                          ['Threshold', msg.intent.condition_value ? `$${msg.intent.condition_value}` : 'n/a'],
                          ['Confidence', `${(msg.intent.confidence * 100).toFixed(0)}%`],
                        ].map(([k, v]) => (
                          <div key={k} style={{ background: 'rgba(30,35,48,0.6)', borderRadius: '6px', padding: '5px 8px' }}>
                            <div style={{ color: '#475569', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k}</div>
                            <div style={{ color: '#94a3b8', fontWeight: '700', marginTop: '1px' }} className="mono-value">{v}</div>
                          </div>
                        ))}
                      </div>
                      {msg.intent.notes && (
                        <div style={{ marginTop: '8px', color: '#475569', fontSize: '11px', fontStyle: 'italic' }}>{msg.intent.notes}</div>
                      )}
                    </div>
                  )}

                  {/* TX skeleton */}
                  {msg.tx && (
                    <details style={{ marginTop: '6px' }}>
                      <summary style={{ cursor: 'pointer', fontSize: '11px', color: '#7c3aed', padding: '4px 0', userSelect: 'none' }}>
                        📦 View unsigned transaction skeleton
                      </summary>
                      <pre style={{
                        background: 'rgba(5,8,19,0.95)', border: '1px solid rgba(124,58,237,0.15)',
                        borderRadius: '8px', padding: '10px', marginTop: '6px',
                        fontSize: '10px', color: '#64748b', overflowX: 'auto',
                        maxHeight: '200px', lineHeight: '1.4',
                      }}>
                        {JSON.stringify(msg.tx, null, 2)}
                      </pre>
                    </details>
                  )}

                  <div style={{ fontSize: '10px', color: '#334155', marginTop: '4px', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                    {msg.ts.toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#475569', fontSize: '13px' }}>
                <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} />
                Parsing command...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{ padding: '14px 16px', borderTop: '1px solid rgba(124,58,237,0.12)' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                ref={inputRef}
                id="vibe-chat-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder='e.g. "Buy 100 WAD if price is below $0.99"'
                disabled={loading}
                style={{
                  flex: 1, background: 'rgba(15,17,23,0.8)',
                  border: '1px solid rgba(124,58,237,0.2)',
                  borderRadius: '10px', padding: '11px 14px',
                  fontSize: '13px', color: '#e2e8f0', outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => e.target.style.borderColor = 'rgba(124,58,237,0.5)'}
                onBlur={e => e.target.style.borderColor = 'rgba(124,58,237,0.2)'}
              />
              <button
                id="vibe-send-btn"
                onClick={() => sendCommand(input)}
                disabled={!input.trim() || loading}
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', opacity: (!input.trim() || loading) ? 0.4 : 1 }}
              >
                <Send size={14} />
                Send
              </button>
            </div>
          </div>
        </div>

        {/* Examples panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="glass-card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '700', marginBottom: '14px' }}>
              Example Commands
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {EXAMPLE_COMMANDS.map((cmd, i) => (
                <button
                  key={i}
                  onClick={() => sendCommand(cmd)}
                  style={{
                    textAlign: 'left', background: 'rgba(15,17,23,0.6)',
                    border: '1px solid rgba(30,35,48,0.8)', borderRadius: '8px',
                    padding: '9px 12px', cursor: 'pointer',
                    fontSize: '12px', color: '#64748b',
                    transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '6px',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'; e.currentTarget.style.color = '#94a3b8' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(30,35,48,0.8)'; e.currentTarget.style.color = '#64748b' }}
                >
                  <ChevronRight size={11} color="#7c3aed" style={{ flexShrink: 0 }} />
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '700', marginBottom: '12px' }}>
              How It Works
            </div>
            {[
              ['1', 'Type a natural language command', '#7c3aed'],
              ['2', 'NLP engine extracts action, amount, condition', '#06b6d4'],
              ['3', 'Transaction skeleton is generated', '#10b981'],
              ['4', 'Connect wallet to sign & submit', '#f59e0b'],
            ].map(([n, label, color]) => (
              <div key={n} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: '10px' }}>
                <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: `${color}20`, border: `1px solid ${color}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ fontSize: '10px', color, fontWeight: '800' }}>{n}</span>
                </div>
                <span style={{ fontSize: '12px', color: '#64748b', lineHeight: '1.4', paddingTop: '2px' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function parseMock(cmd) {
  const lower = cmd.toLowerCase()
  let action = 'unknown', amount = null, asset = 'WAD', condType = null, condVal = null
  const amtMatch = cmd.match(/(\d[\d,]*(?:\.\d+)?)/)?.[1]
  if (amtMatch) amount = parseFloat(amtMatch.replace(',', ''))
  if (/buy|purchase/.test(lower)) { action = 'buy'; condType = 'always' }
  if (/sell/.test(lower)) { action = 'sell'; condType = 'always' }
  if (/swap/.test(lower)) action = 'swap'
  if (/opt.?in/.test(lower)) action = 'opt_in'
  if (/monitor|watch/.test(lower)) action = 'monitor'
  const priceMatch = cmd.match(/\$?(\d+\.\d+)/)
  if (priceMatch) {
    condVal = parseFloat(priceMatch[1])
    condType = lower.includes('below') ? 'price_below' : lower.includes('above') ? 'price_above' : condType
  }
  return {
    raw_input: cmd, action, asset, amount, condition_type: condType, condition_value: condVal,
    confidence: action !== 'unknown' ? 0.82 : 0.15,
    notes: `${action} ${amount || '?'} ${asset}${condVal ? ` @ $${condVal}` : ''}`,
    tx_skeleton: action !== 'unknown' ? { type: action, asset_id: 6779767, amount_base_units: amount ? Math.floor(amount * 1e6) : 0, note: 'VoiSage unsigned tx skeleton' } : null,
  }
}

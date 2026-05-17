import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ReferenceLine, ComposedChart
} from 'recharts'
import { useState } from 'react'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-emerald-950 border border-forest-800 rounded-xl p-4 shadow-2xl backdrop-blur-md">
      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">{formatTime(label)}</div>
      {payload.map(p => (
        <div key={p.dataKey} className="text-sm font-mono font-black text-lime-accent">
          ${p.value?.toFixed(4)}
        </div>
      ))}
    </div>
  )
}

function formatTime(ts) {
  if (!ts) return ''
  try { return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
  catch { return ts }
}

export default function PriceChart({ history, loading }) {
  const [range, setRange] = useState('24H')
  
  const data = history.map(h => ({
    ts: h.timestamp,
    price: +h.price,
    volume: h.volume,
  }))

  const minPrice = data.length ? Math.min(...data.map(d => d.price)) : 0.97
  const maxPrice = data.length ? Math.max(...data.map(d => d.price)) : 1.01

  return (
    <div className="glass-card p-6 flex flex-col h-[380px]">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">WAD / USD Price Chart</h3>
        </div>
        <div className="flex bg-forest-800 rounded-lg p-1">
          {['1H', '24H', '7D', '30D'].map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${
                range === r ? 'bg-emerald-950 text-lime-accent shadow-lg' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1">
        {loading ? (
          <div className="h-full flex items-center justify-center text-slate-600 text-xs font-bold uppercase tracking-widest">
            Loading market data...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b8ff20" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#b8ff20" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="ts"
                tickFormatter={formatTime}
                tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[minPrice - 0.005, maxPrice + 0.005]}
                tickFormatter={v => `$${v.toFixed(3)}`}
                tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#b8ff20', strokeWidth: 1, strokeDasharray: '4 4' }} />
              
              <ReferenceLine
                y={1.0}
                stroke="#64748b"
                strokeDasharray="4 4"
                label={{ value: '$1.00', position: 'right', fill: '#64748b', fontSize: 10, fontWeight: 700 }}
              />

              <Area
                type="monotone"
                dataKey="price"
                stroke="#b8ff20"
                strokeWidth={3}
                fill="url(#priceGrad)"
                dot={false}
                activeDot={{ r: 5, fill: '#b8ff20', stroke: '#050805', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="flex items-center gap-6 mt-4">
         <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-lime-accent rounded-full" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">WAD Price</span>
         </div>
         <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-slate-600 rounded-full border-t border-dashed" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Target Price</span>
         </div>
      </div>
    </div>
  )
}

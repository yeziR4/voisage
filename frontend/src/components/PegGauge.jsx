import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'

export default function PegGauge({ deviation }) {
  const normalizedDev = Math.max(-1, Math.min(1, deviation || 0))
  
  const data = [
    { value: 1, color: '#ff4d4d' }, // Section 1: Undervalued
    { value: 1, color: '#b8ff20' }, // Section 2: Tolerance
    { value: 1, color: '#f4c430' }, // Section 3: Overvalued
  ]

  // needle angle: 180 (at -1%) to 0 (at +1%)
  const needleAngle = 180 - ((normalizedDev + 1) * 90)

  return (
    <div className="glass-card p-6 flex flex-col h-[380px] overflow-hidden relative">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Peg Deviation Gauge</h3>
      </div>
      
      <div className="flex-1 w-full h-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 40 }}>
            {/* Background Track */}
            <Pie
              data={[{ value: 1 }]}
              cx="50%"
              cy="70%"
              startAngle={180}
              endAngle={0}
              innerRadius={70}
              outerRadius={95}
              dataKey="value"
              stroke="none"
              fill="#1a231a"
              isAnimationActive={false}
            />
            
            {/* Colored Sectors */}
            <Pie
              data={data}
              cx="50%"
              cy="70%"
              startAngle={180}
              endAngle={0}
              innerRadius={72}
              outerRadius={93}
              paddingAngle={2}
              dataKey="value"
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} opacity={0.3} />
              ))}
            </Pie>
            
            {/* Needle Arc */}
            <Pie
               data={[{ value: 1 }]}
               cx="50%"
               cy="70%"
               startAngle={needleAngle + 3}
               endAngle={needleAngle - 3}
               innerRadius={65}
               outerRadius={100}
               dataKey="value"
               stroke="none"
               fill="#b8ff20"
               className="neon-lime shadow-[0_0_20px_rgba(184,255,32,0.8)]"
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Value Overlay */}
      <div className="absolute top-[55%] left-1/2 -translate-x-1/2 text-center pointer-events-none">
         <div className="text-4xl font-mono font-black text-white drop-shadow-2xl">
            {deviation >= 0 ? '+' : ''}{deviation?.toFixed(2)}%
         </div>
         <div className={`text-[10px] font-bold uppercase tracking-widest mt-2 px-3 py-1 rounded-full bg-forest-800 border border-forest-800 ${Math.abs(deviation) < 0.5 ? 'text-lime-accent' : 'text-yellow-500'}`}>
            {Math.abs(deviation) < 0.5 ? 'Within Tolerance' : 'Deviation Alert'}
         </div>
      </div>

      {/* Footer Labels */}
      <div className="flex justify-between items-end pb-4 px-2">
         <div className="text-center">
            <span className="text-[10px] font-bold text-slate-600 block">-1%</span>
            <span className="text-[8px] text-slate-700 font-black uppercase tracking-tighter">Undervalued</span>
         </div>
         <div className="text-center pb-1">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
               <div className="w-1.5 h-1.5 rounded-full border border-slate-700" />
               Target: $1.00
            </div>
         </div>
         <div className="text-center">
            <span className="text-[10px] font-bold text-slate-600 block">+1%</span>
            <span className="text-[8px] text-slate-700 font-black uppercase tracking-tighter">Overvalued</span>
         </div>
      </div>
    </div>
  )
}

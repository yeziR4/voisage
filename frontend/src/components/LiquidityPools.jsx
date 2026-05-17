export default function LiquidityPools({ pools, loading }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="text-left">
            <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">Pool</th>
            <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">TVL</th>
            <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest">24h Volume</th>
            <th className="pb-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest text-right">Utilization</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-forest-800/50">
          {loading ? (
            <tr>
              <td colSpan={4} className="py-8 text-center text-[11px] font-bold text-slate-600 uppercase tracking-widest">Loading...</td>
            </tr>
          ) : pools.map((pool, i) => (
            <tr key={i} className="group hover:bg-forest-800/30 transition-colors">
              <td className="py-3 text-[11px] font-bold text-slate-200">{pool.pair}</td>
              <td className="py-3 text-[11px] font-mono font-bold text-slate-400">${(pool.tvl_usd / 1e6).toFixed(2)}M</td>
              <td className="py-3 text-[11px] font-mono font-bold text-slate-400">${(pool.volume_24h / 1e3).toFixed(0)}K</td>
              <td className="py-3 text-right">
                <div className="inline-flex w-20 h-1.5 bg-forest-800 rounded-full overflow-hidden">
                   <div 
                      className="h-full bg-lime-accent rounded-full neon-lime" 
                      style={{ width: `${60 + Math.random() * 30}%` }}
                   />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

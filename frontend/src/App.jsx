import { useEffect, useMemo, useState } from 'react'

const DATA_URL = '/data/scanner_results.json'

function formatNum(n) {
  if (n == null || n === '') return '—'
  if (typeof n === 'number') {
    if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T'
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B'
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M'
    if (n >= 1e3) return (n / 1e3).toFixed(2) + 'K'
    return n.toFixed(2)
  }
  return String(n)
}

function formatPct(n) {
  if (n == null || n === '') return '—'
  const x = Number(n)
  if (Number.isNaN(x)) return '—'
  const s = x >= 0 ? '+' + x.toFixed(2) : x.toFixed(2)
  return s + '%'
}

export default function App() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [timeframeFilter, setTimeframeFilter] = useState('all')
  const [crossoverFilter, setCrossoverFilter] = useState('all')
  const [industryFilter, setIndustryFilter] = useState('all')
  const [analystFilter, setAnalystFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState('crossover_date')
  const [sortDir, setSortDir] = useState('desc')

  useEffect(() => {
    fetch(DATA_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Failed to load'))))
      .then((d) => {
        setData(d)
        setError(null)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const results = data?.results ?? []
  const meta = data?.meta ?? {}

  const industries = useMemo(() => {
    const set = new Set()
    results.forEach((r) => r.industry && set.add(r.industry))
    return ['all', ...[...set].sort()]
  }, [results])

  const analysts = useMemo(() => {
    const set = new Set()
    results.forEach((r) => r.analyst_recommendation && set.add(r.analyst_recommendation))
    return ['all', ...[...set].sort()]
  }, [results])

  const filtered = useMemo(() => {
    let list = [...results]
    if (timeframeFilter !== 'all') list = list.filter((r) => r.timeframe === timeframeFilter)
    if (crossoverFilter !== 'all') list = list.filter((r) => r.crossover_type === crossoverFilter)
    if (industryFilter !== 'all') list = list.filter((r) => r.industry === industryFilter)
    if (analystFilter !== 'all') list = list.filter((r) => r.analyst_recommendation === analystFilter)
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (r) =>
          (r.ticker && r.ticker.toLowerCase().includes(q)) ||
          (r.company_name && r.company_name.toLowerCase().includes(q))
      )
    }
    return list
  }, [results, timeframeFilter, crossoverFilter, industryFilter, analystFilter, search])

  const sorted = useMemo(() => {
    const list = [...filtered]
    list.sort((a, b) => {
      let va = a[sortKey]
      let vb = b[sortKey]
      if (va == null) va = sortDir === 'asc' ? Infinity : -Infinity
      if (vb == null) vb = sortDir === 'asc' ? Infinity : -Infinity
      if (typeof va === 'string') return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va)
      return sortDir === 'asc' ? va - vb : vb - va
    })
    return list
  }, [filtered, sortKey, sortDir])

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else setSortKey(key)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-amber-400/90">Loading scanner data…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-red-400 mb-2">Could not load data: {error}</p>
          <p className="text-slate-400 text-sm">Ensure /data/scanner_results.json exists (run the scanner or use sample data).</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-700/60 bg-slate-900/80 backdrop-blur">
        <div className="max-w-[1600px] mx-auto px-4 py-5">
          <h1 className="text-xl font-semibold text-amber-400/95 tracking-tight">
            Golden & Death Cross Stock Scanner
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            SMA 50/200 crossovers in the last 7 days · Large-cap US equities
          </p>
          {meta.generated_at && (
            <p className="text-slate-500 text-xs mt-1">Data as of {meta.generated_at.replace('T', ' ').replace('Z', ' UTC')}</p>
          )}
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-4 py-4">
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 mb-4 text-sm text-amber-200/90">
          <strong>Disclaimer:</strong> DCF target prices are estimated intrinsic value from Financial Modeling Prep and are for educational purposes only. Not investment advice.
        </div>

        <div className="flex flex-wrap gap-3 items-center mb-4">
          <input
            type="text"
            placeholder="Search ticker or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-lg border border-slate-600 bg-slate-800/80 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-500/50 focus:outline-none focus:ring-1 focus:ring-amber-500/30 min-w-[200px]"
          />
          <select
            value={timeframeFilter}
            onChange={(e) => setTimeframeFilter(e.target.value)}
            className="rounded-lg border border-slate-600 bg-slate-800/80 px-3 py-2 text-sm text-slate-100 focus:border-amber-500/50 focus:outline-none"
          >
            <option value="all">All timeframes</option>
            <option value="4h">4 Hour</option>
            <option value="1d">Daily</option>
            <option value="1w">Weekly</option>
          </select>
          <select
            value={crossoverFilter}
            onChange={(e) => setCrossoverFilter(e.target.value)}
            className="rounded-lg border border-slate-600 bg-slate-800/80 px-3 py-2 text-sm text-slate-100 focus:border-amber-500/50 focus:outline-none"
          >
            <option value="all">All crossovers</option>
            <option value="golden">Golden Cross</option>
            <option value="death">Death Cross</option>
          </select>
          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="rounded-lg border border-slate-600 bg-slate-800/80 px-3 py-2 text-sm text-slate-100 focus:border-amber-500/50 focus:outline-none max-w-[180px]"
            title="Industry"
          >
            <option value="all">All industries</option>
            {industries.filter((i) => i !== 'all').map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
          <select
            value={analystFilter}
            onChange={(e) => setAnalystFilter(e.target.value)}
            className="rounded-lg border border-slate-600 bg-slate-800/80 px-3 py-2 text-sm text-slate-100 focus:border-amber-500/50 focus:outline-none"
          >
            <option value="all">All analyst recs</option>
            {analysts.filter((a) => a !== 'all').map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <span className="text-slate-500 text-sm">{sorted.length} result{sorted.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-700/60 bg-slate-900/40">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-700/60">
                {[
                  ['ticker', 'Ticker'],
                  ['company_name', 'Company'],
                  ['industry', 'Industry'],
                  ['market_cap', 'Market Cap'],
                  ['timeframe', 'TF'],
                  ['crossover_type', 'Type'],
                  ['crossover_date', 'Date'],
                  ['price', 'Price'],
                  ['sma50', 'SMA 50'],
                  ['sma200', 'SMA 200'],
                  ['average_volume', 'Avg Vol'],
                  ['current_volume', 'Vol'],
                  ['dividend_yield', 'Div %'],
                  ['analyst_recommendation', 'Analyst'],
                  ['earnings_date', 'Earnings'],
                  ['dcf_target_price', 'DCF Target'],
                  ['upside_pct', 'Upside %'],
                ].map(([key, label]) => (
                  <th
                    key={key}
                    onClick={() => toggleSort(key)}
                    className="text-left py-3 px-3 text-slate-400 font-medium cursor-pointer hover:text-amber-400/80 whitespace-nowrap"
                  >
                    {label} {sortKey === key && (sortDir === 'asc' ? '↑' : '↓')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((row, i) => (
                <tr
                  key={`${row.ticker}-${row.timeframe}-${row.crossover_date}-${i}`}
                  className="border-b border-slate-700/40 hover:bg-slate-800/40"
                >
                  <td className="py-2.5 px-3 font-mono font-medium text-amber-400/90">{row.ticker}</td>
                  <td className="py-2.5 px-3 text-slate-200 max-w-[140px] truncate" title={row.company_name}>{row.company_name || '—'}</td>
                  <td className="py-2.5 px-3 text-slate-400 max-w-[120px] truncate" title={row.industry}>{row.industry || '—'}</td>
                  <td className="py-2.5 px-3 text-slate-300 tabular-nums">{formatNum(row.market_cap)}</td>
                  <td className="py-2.5 px-3 text-slate-400">{row.timeframe || '—'}</td>
                  <td className="py-2.5 px-3">
                    <span className={row.crossover_type === 'golden' ? 'text-emerald-400' : 'text-rose-400'}>
                      {row.crossover_type === 'golden' ? 'Golden' : 'Death'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">{row.crossover_date || '—'}</td>
                  <td className="py-2.5 px-3 text-slate-200 tabular-nums">{row.price != null ? Number(row.price).toFixed(2) : '—'}</td>
                  <td className="py-2.5 px-3 text-slate-300 tabular-nums">{row.sma50 != null ? Number(row.sma50).toFixed(2) : '—'}</td>
                  <td className="py-2.5 px-3 text-slate-300 tabular-nums">{row.sma200 != null ? Number(row.sma200).toFixed(2) : '—'}</td>
                  <td className="py-2.5 px-3 text-slate-400 tabular-nums">{formatNum(row.average_volume)}</td>
                  <td className="py-2.5 px-3 text-slate-400 tabular-nums">{formatNum(row.current_volume)}</td>
                  <td className="py-2.5 px-3 text-slate-400 tabular-nums">{row.dividend_yield != null ? Number(row.dividend_yield).toFixed(2) + '%' : '—'}</td>
                  <td className="py-2.5 px-3 text-slate-400 capitalize">{row.analyst_recommendation || '—'}</td>
                  <td className="py-2.5 px-3 text-slate-400">{row.earnings_date || '—'}</td>
                  <td className="py-2.5 px-3 text-slate-300 tabular-nums">{row.dcf_target_price != null ? Number(row.dcf_target_price).toFixed(2) : '—'}</td>
                  <td className="py-2.5 px-3 tabular-nums">
                    {row.upside_pct != null ? (
                      <span className={row.upside_pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{formatPct(row.upside_pct)}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sorted.length === 0 && (
          <p className="text-slate-500 text-center py-8">No crossovers match the current filters.</p>
        )}
      </div>
    </div>
  )
}

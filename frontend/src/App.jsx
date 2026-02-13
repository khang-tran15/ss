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

const COLUMNS = [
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
]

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
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-slate-600">Loading scanner data…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <div className="text-center max-w-sm">
          <p className="text-red-600 font-medium mb-2">Couldn’t load data</p>
          <p className="text-slate-500 text-sm">Data updates automatically. Please try again later.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <h1 className="text-2xl font-semibold text-slate-800">
            Golden & Death Cross Scanner
          </h1>
          <p className="text-slate-500 mt-1">
            Sort by any column or use the menu below. Data updates automatically.
          </p>
          {meta.generated_at && (
            <p className="text-slate-400 text-sm mt-2">
              As of {meta.generated_at.replace('T', ' ').replace('Z', ' UTC')}
            </p>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Disclaimer */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-6 text-sm text-amber-800">
          <strong>Disclaimer:</strong> DCF values are estimates from Financial Modeling Prep, for education only. Not investment advice.
        </div>

        {/* Sort & filters card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4 sm:p-5 mb-6">
          <h2 className="text-sm font-semibold text-slate-700 mb-3">Sort & filter</h2>
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2">
              <label className="text-slate-600 text-sm">Sort by</label>
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              >
                <optgroup label="Fundamental &amp; Metadata">
                  <option value="industry">Industry</option>
                  <option value="market_cap">Market Cap</option>
                  <option value="dividend_yield">Dividend Yield</option>
                  <option value="analyst_recommendation">Analyst Recommendation</option>
                  <option value="earnings_date">Earnings Date</option>
                  <option value="average_volume">Average Volume</option>
                  <option value="current_volume">Current Volume</option>
                  <option value="price">Current Price</option>
                  <option value="dcf_target_price">DCF Target Price</option>
                  <option value="upside_pct">% Upside / Downside</option>
                </optgroup>
                <optgroup label="Crossover">
                  <option value="timeframe">Timeframe</option>
                  <option value="crossover_type">Crossover Type</option>
                  <option value="crossover_date">Crossover Date</option>
                </optgroup>
                <optgroup label="Identity">
                  <option value="ticker">Ticker</option>
                  <option value="company_name">Company Name</option>
                </optgroup>
              </select>
              <button
                type="button"
                onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                {sortDir === 'asc' ? '↑ Asc' : '↓ Desc'}
              </button>
            </div>
            <span className="text-slate-400 text-sm">{sorted.length} result{sorted.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="flex flex-wrap gap-3 items-center mt-3 pt-3 border-t border-slate-100">
            <input
              type="text"
              placeholder="Search ticker or company"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 w-48"
            />
            <select
              value={timeframeFilter}
              onChange={(e) => setTimeframeFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              <option value="all">All timeframes</option>
              <option value="4h">4 Hour</option>
              <option value="1d">Daily</option>
              <option value="1w">Weekly</option>
            </select>
            <select
              value={crossoverFilter}
              onChange={(e) => setCrossoverFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              <option value="all">All crossovers</option>
              <option value="golden">Golden Cross</option>
              <option value="death">Death Cross</option>
            </select>
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 max-w-[160px]"
            >
              <option value="all">All industries</option>
              {industries.filter((i) => i !== 'all').map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
            <select
              value={analystFilter}
              onChange={(e) => setAnalystFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
              <option value="all">All analyst recs</option>
              {analysts.filter((a) => a !== 'all').map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {COLUMNS.map(([key, label]) => (
                    <th
                      key={key}
                      onClick={() => toggleSort(key)}
                      className="text-left py-3 px-4 text-slate-600 font-medium cursor-pointer hover:text-sky-600 whitespace-nowrap"
                    >
                      {label} {sortKey === key && (sortDir === 'asc' ? ' ↑' : ' ↓')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((row, i) => (
                  <tr
                    key={`${row.ticker}-${row.timeframe}-${row.crossover_date}-${i}`}
                    className="border-b border-slate-100 hover:bg-slate-50/80"
                  >
                    <td className="py-3 px-4 font-medium text-sky-700">{row.ticker}</td>
                    <td className="py-3 px-4 text-slate-800 max-w-[140px] truncate" title={row.company_name}>{row.company_name || '—'}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-[120px] truncate" title={row.industry}>{row.industry || '—'}</td>
                    <td className="py-3 px-4 text-slate-700 tabular-nums">{formatNum(row.market_cap)}</td>
                    <td className="py-3 px-4 text-slate-600">{row.timeframe || '—'}</td>
                    <td className="py-3 px-4">
                      <span className={row.crossover_type === 'golden' ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'}>
                        {row.crossover_type === 'golden' ? 'Golden' : 'Death'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{row.crossover_date || '—'}</td>
                    <td className="py-3 px-4 text-slate-800 tabular-nums font-medium">{row.price != null ? Number(row.price).toFixed(2) : '—'}</td>
                    <td className="py-3 px-4 text-slate-600 tabular-nums">{row.sma50 != null ? Number(row.sma50).toFixed(2) : '—'}</td>
                    <td className="py-3 px-4 text-slate-600 tabular-nums">{row.sma200 != null ? Number(row.sma200).toFixed(2) : '—'}</td>
                    <td className="py-3 px-4 text-slate-600 tabular-nums">{formatNum(row.average_volume)}</td>
                    <td className="py-3 px-4 text-slate-600 tabular-nums">{formatNum(row.current_volume)}</td>
                    <td className="py-3 px-4 text-slate-600 tabular-nums">{row.dividend_yield != null ? Number(row.dividend_yield).toFixed(2) + '%' : '—'}</td>
                    <td className="py-3 px-4 text-slate-600 capitalize">{row.analyst_recommendation || '—'}</td>
                    <td className="py-3 px-4 text-slate-600">{row.earnings_date || '—'}</td>
                    <td className="py-3 px-4 text-slate-700 tabular-nums">{row.dcf_target_price != null ? Number(row.dcf_target_price).toFixed(2) : '—'}</td>
                    <td className="py-3 px-4 tabular-nums">
                      {row.upside_pct != null ? (
                        <span className={row.upside_pct >= 0 ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'}>{formatPct(row.upside_pct)}</span>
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
            <p className="text-slate-500 text-center py-12">No results match your filters. Try changing the filters above.</p>
          )}
        </div>
      </main>
    </div>
  )
}

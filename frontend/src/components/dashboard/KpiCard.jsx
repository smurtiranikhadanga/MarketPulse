import { Link } from 'react-router-dom'

const toneStyles = {
  purple: {
    iconWrap: 'bg-brand-100 text-brand-600',
    stroke: '#5f48ea',
    fillId: 'mpSparkPurple',
  },
  blue: {
    iconWrap: 'bg-azure-100 text-azure-600',
    stroke: '#2e90fa',
    fillId: 'mpSparkBlue',
  },
  green: {
    iconWrap: 'bg-emerald-100 text-emerald-600',
    stroke: '#16b364',
    fillId: 'mpSparkGreen',
  },
  orange: {
    iconWrap: 'bg-amber-100 text-amber-600',
    stroke: '#f79009',
    fillId: 'mpSparkOrange',
  },
}

const kpiIcons = {
  companies: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h2m4 0h2M8 11h2m4 0h2M10 21v-5h4v5" /></>,
  contacts: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0m2-9a3 3 0 0 0 0-6m1 8a4.5 4.5 0 0 1 3 4" /></>,
  leads: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /></>,
  intent: <><path d="M12 3c2 3 5 5.5 5 9a5 5 0 1 1-10 0c0-2 1-3.8 2.2-5.2.3 1.5 1.3 2.5 2.5 2.7C11 7.2 11.4 5 12 3Z" /></>,
  campaigns: <><path d="m4 13 13 5V6L4 11v2Zm0 0 2 6h4l-2-5" /><path d="M20 9a4 4 0 0 1 0 6" /></>,
  converted: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
  conversion: <><path d="M7 17 17 7M8 7h9v9" /><path d="M4 20h16" /></>,
  pipeline: <><path d="M4 19V5m0 14h16" /><path d="M8 15v-3m4 3V8m4 7v-5" /></>,
}

function Sparkline({ points, stroke, fillId }) {
  if (!Array.isArray(points) || points.length < 2) {
    return (
      <div className="mt-3 flex h-7 items-end">
        <div className="h-[2px] w-full rounded-full bg-surface-100" />
      </div>
    )
  }

  const width = 220
  const height = 34
  const pad = 3
  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1

  const coords = points.map((val, index) => {
    const x = pad + (index / (points.length - 1)) * (width - pad * 2)
    const y = height - pad - ((val - min) / range) * (height - pad * 2)
    return { x, y }
  })

  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L ${coords.at(-1).x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`

  return (
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="mt-2 h-8 w-full overflow-visible">
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.18" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${fillId})`} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function KpiCard({ metric, value, trend, sparkline, state = 'unavailable', errorMessage, variant = 'primary' }) {
  const tone = toneStyles[metric.tone] ?? toneStyles.purple
  const hasValue = value !== undefined && value !== null && state !== 'loading' && state !== 'error'
  const displayValue = hasValue ? value : '—'
  const isCompact = variant === 'secondary'

  const formattedTrend = typeof trend === 'number' && Number.isFinite(trend)
    ? { direction: trend < 0 ? 'down' : 'up', label: `${trend >= 0 ? '↑' : '↓'} ${Math.abs(trend)}%` }
    : trend && typeof trend === 'object'
      ? { direction: trend.direction, label: trend.value }
      : null

  return (
    <article className="mp-card group flex min-w-0 flex-col justify-between p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md hover:shadow-slate-900/[0.04]">
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden="true"
          className={`grid shrink-0 place-items-center rounded-full ${isCompact ? 'size-10' : 'size-11'} ${tone.iconWrap}`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5">
            {kpiIcons[metric.icon]}
          </svg>
        </span>

        <div className="min-w-0 flex-1">
          {metric.to ? (
            <Link to={metric.to} className="block truncate text-xs font-medium text-ink-500 transition-colors hover:text-brand-600">
              {metric.label}
            </Link>
          ) : (
            <h3 className="truncate text-xs font-medium text-ink-500">{metric.label}</h3>
          )}

          {state === 'loading' ? (
            <div role="status" aria-label={`Loading ${metric.label}`} className="mt-2 h-7 w-24 animate-pulse rounded-md bg-surface-100" />
          ) : (
            <p
              className={`mt-1 font-bold tracking-tight text-ink-950 ${isCompact ? 'text-xl' : 'text-[26px] leading-8'}`}
              aria-label={`${metric.label}: ${hasValue ? displayValue : 'no data available'}`}
            >
              {displayValue}
            </p>
          )}

          {formattedTrend && (
            <p className={`mt-1 text-xs font-semibold ${formattedTrend.direction === 'down' ? 'text-rose-400' : 'text-emerald-600'}`}>
              {formattedTrend.label}
            </p>
          )}

          {state === 'error' && (
            <span role="alert" className="mt-1 block text-[11px] leading-4 text-rose-400">
              {errorMessage || `Could not load ${metric.label.toLowerCase()}.`}
            </span>
          )}
          {(state === 'unavailable' || state === 'empty') && !hasValue && (
            <span className="mt-1 block text-[11px] leading-4 text-ink-500">
              {state === 'empty' ? 'No records yet' : 'Data unavailable'}
            </span>
          )}
        </div>
      </div>

      {!isCompact && <Sparkline points={sparkline} stroke={tone.stroke} fillId={`${tone.fillId}-${metric.key}`} />}
    </article>
  )
}

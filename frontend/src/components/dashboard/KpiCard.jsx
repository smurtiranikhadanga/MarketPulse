import { Link } from 'react-router-dom'

const toneStyles = {
  purple: {
    iconWrap: 'bg-brand-100 text-brand-700 ring-brand-600/15',
    link: 'text-brand-700 hover:text-brand-600',
    stroke: '#845adf',
  },
  blue: {
    iconWrap: 'bg-azure-100 text-azure-600 ring-azure-600/15',
    link: 'text-azure-600 hover:text-sky-700',
    stroke: '#23b7e5',
  },
  green: {
    iconWrap: 'bg-emerald-100 text-emerald-600 ring-emerald-600/15',
    link: 'text-emerald-600 hover:text-emerald-700',
    stroke: '#26bf94',
  },
  orange: {
    iconWrap: 'bg-amber-100 text-amber-600 ring-amber-600/20',
    link: 'text-amber-700 hover:text-amber-600',
    stroke: '#f5b849',
  },
}

const kpiIcons = {
  companies: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h2m4 0h2M8 11h2m4 0h2M10 21v-5h4v5" /></>,
  contacts: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0m2-9a3 3 0 0 0 0-6m1 8a4.5 4.5 0 0 1 3 4" /></>,
  leads: <><path d="M4 19V5m0 14h16" /><path d="m7 15 4-4 3 2 5-6" /></>,
  intent: <><path d="M12 3v3m0 12v3m9-9h-3M6 12H3m15.36-6.36-2.12 2.12M7.76 16.24l-2.12 2.12m12.72 0-2.12-2.12M7.76 7.76 5.64 5.64" /><circle cx="12" cy="12" r="4" /></>,
  campaigns: <><path d="m4 13 13 5V6L4 11v2Zm0 0 2 6h4l-2-5" /><path d="M20 9a4 4 0 0 1 0 6" /></>,
  converted: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
  conversion: <><path d="M7 17 17 7M8 7h9v9" /><path d="M4 20h16" /></>,
  pipeline: <><path d="M4 19V5m0 14h16" /><path d="M8 15v-3m4 3V8m4 7v-5" /></>,
}

function Sparkline({ points, stroke }) {
  if (!Array.isArray(points) || points.length < 2) return null

  const width = 84
  const height = 28
  const pad = 2
  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1

  const coords = points.map((val, index) => {
    const x = pad + (index / (points.length - 1)) * (width - pad * 2)
    const y = height - pad - ((val - min) / range) * (height - pad * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      className="h-7 w-[84px] overflow-visible"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(' ')}
      />
    </svg>
  )
}

/** Numeric `value` is supplied by the caller; zero is displayed as zero and an omitted value as unavailable. */
export function KpiCard({ metric, value, trend, sparkline, state = 'unavailable', errorMessage, variant = 'primary' }) {
  const tone = toneStyles[metric.tone] ?? toneStyles.purple
  const hasValue = value !== undefined && value !== null && state !== 'loading' && state !== 'error'
  const displayValue = hasValue ? value : '—'
  const isCompact = variant === 'secondary'

  return (
    <article
      className={`group flex min-w-0 flex-col justify-between rounded-xl border border-line bg-white shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md hover:shadow-slate-900/[0.04] ${
        isCompact ? 'p-4 sm:p-5' : 'min-h-[146px] p-5'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            aria-hidden="true"
            className={`grid shrink-0 place-items-center rounded-full ring-1 ring-inset ${
              isCompact ? 'size-10' : 'size-11'
            } ${tone.iconWrap}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5">
              {kpiIcons[metric.icon]}
            </svg>
          </span>

          <div className="min-w-0">
            <h3 className="truncate text-[13px] font-medium text-ink-500">{metric.label}</h3>
            {state === 'loading' ? (
              <div role="status" aria-label={`Loading ${metric.label}`} className="mt-2 h-7 w-20 animate-pulse rounded-md bg-slate-100" />
            ) : (
              <p
                className={`mt-1 font-bold tracking-tight text-ink-950 ${isCompact ? 'text-xl' : 'text-[26px] leading-8'}`}
                aria-label={`${metric.label}: ${hasValue ? displayValue : 'no data available'}`}
              >
                {displayValue}
              </p>
            )}
            {state === 'error' && (
              <span role="alert" className="mt-1 block text-[11px] leading-4 text-rose-600">
                {errorMessage || `Could not load ${metric.label.toLowerCase()}.`}
              </span>
            )}
            {(state === 'unavailable' || state === 'empty') && !hasValue && (
              <span className="mt-1 block text-[11px] leading-4 text-ink-500">
                {state === 'empty' ? 'No records available' : 'Data unavailable'}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end justify-between">
          <Sparkline points={sparkline} stroke={tone.stroke} />
          {trend && (
            <div className="mt-2 text-right">
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
                  trend.direction === 'down' ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {trend.value}
              </span>
              {trend.label && <span className="block text-[11px] text-ink-500">{trend.label}</span>}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        {metric.to ? (
          <Link
            to={metric.to}
            className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${tone.link}`}
          >
            <span>View All</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <span className="text-xs text-ink-500">{metric.definition}</span>
        )}

        <span className="truncate text-[11px] text-ink-500" title={metric.note || metric.definition}>
          {metric.note ? metric.note : metric.definition}
        </span>
      </div>
    </article>
  )
}


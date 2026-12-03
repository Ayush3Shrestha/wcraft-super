import { useEffect, useMemo, useRef, useState } from "react"
import { Loader2, TrendingDown, TrendingUp } from "lucide-react"
import ApiService from "../../services/apiService"
import { formatRs } from "./adminUi"

// Line charts of the silver and gold price per tola, one per metal: gold is
// ~70× silver, so on one shared scale silver would be a flat line.

const RANGES = [
  { value: 30, label: "1M" },
  { value: 90, label: "3M" },
  { value: 365, label: "1Y" },
  { value: 0, label: "All" },
]
const HISTORY_LIMIT = 1000 // about three years of daily prices
const HEIGHT = 220
const PAD = { top: 16, right: 16, bottom: 28, left: 64 }
const DAY = 24 * 60 * 60 * 1000
const TIME_ZONE = "Asia/Kathmandu"

const shortDate = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: TIME_ZONE })
const fullDate = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE })
// Axis labels: 3,355 / 2.44 L (lakh) so gold fits
const axisRs = (n) => (n >= 100000 ? `${(n / 100000).toFixed(n >= 1000000 ? 1 : 2)} L` : Math.round(n).toLocaleString("en-US"))

// Round, evenly spaced axis values covering min..max
function niceTicks(min, max, count = 4) {
  if (min === max) {
    const pad = Math.max(1, Math.abs(min) * 0.02)
    min -= pad
    max += pad
  }
  const raw = (max - min) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)
  const start = Math.floor(min / step) * step
  const ticks = []
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(v)
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step)
  return ticks
}

function useWidth(ref) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const measure = () => setWidth(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return width
}

function MetalChart({ title, color, points, range }) {
  const boxRef = useRef(null)
  const width = useWidth(boxRef)
  const [hover, setHover] = useState(null)

  const shown = useMemo(() => {
    if (!points.length || !range) return points
    const cutoff = points[points.length - 1].t - range * DAY
    return points.filter((p) => p.t >= cutoff)
  }, [points, range])

  const first = shown[0]
  const last = shown[shown.length - 1]
  const change = first && last ? last.price - first.price : 0
  const percent = first?.price ? (change / first.price) * 100 : 0

  const plotW = Math.max(0, width - PAD.left - PAD.right)
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const ticks = shown.length ? niceTicks(Math.min(...shown.map((p) => p.price)), Math.max(...shown.map((p) => p.price))) : []
  const yMin = ticks[0]
  const yMax = ticks[ticks.length - 1]
  const tMin = first?.t ?? 0
  const tMax = last?.t ?? 1
  const x = (t) => PAD.left + (tMax === tMin ? plotW / 2 : ((t - tMin) / (tMax - tMin)) * plotW)
  const y = (v) => PAD.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH

  const line = shown.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.price).toFixed(1)}`).join(" ")
  const area = shown.length > 1 ? `${line} L${x(tMax).toFixed(1)},${PAD.top + plotH} L${x(tMin).toFixed(1)},${PAD.top + plotH} Z` : ""
  // About five date labels along the bottom
  const dateLabels = shown.length ? [...new Set([0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * (shown.length - 1))))].map((i) => shown[i]) : []

  function onMove(e) {
    if (!shown.length) return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - rect.left
    let best = shown[0]
    for (const p of shown) if (Math.abs(x(p.t) - px) < Math.abs(x(best.t) - px)) best = p
    setHover(best)
  }

  const gradientId = `price-fill-${title}`
  const tip = hover && {
    left: Math.min(Math.max(x(hover.t), PAD.left + 70), width - 70),
    top: y(hover.price),
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900" style={{ fontFamily: "var(--wc-font-sans)" }}>
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
            {title} per tola
          </h2>
          <p className="mt-1 text-2xl font-bold text-gray-900">{last ? formatRs(last.price) : "—"}</p>
        </div>
        {shown.length > 1 && (
          <p className={`flex items-center gap-1 text-sm font-medium ${change > 0 ? "text-green-700" : change < 0 ? "text-red-700" : "text-gray-500"}`}>
            {change > 0 ? <TrendingUp className="h-4 w-4" /> : change < 0 ? <TrendingDown className="h-4 w-4" /> : null}
            {change === 0 ? "No change" : `${change > 0 ? "+" : "-"}${formatRs(Math.abs(change))} (${Math.abs(percent).toFixed(1)}%)`}
            <span className="font-normal text-gray-500">since {shortDate(first.t)}</span>
          </p>
        )}
      </div>

      <div ref={boxRef} className="relative mt-4" style={{ height: HEIGHT }}>
        {shown.length < 2 ? (
          <p className="flex h-full items-center justify-center text-sm text-gray-500">
            {shown.length ? "Only one day recorded in this range." : "No prices recorded in this range."}
          </p>
        ) : (
          width > 0 && (
            <>
              <svg
                width={width}
                height={HEIGHT}
                role="img"
                aria-label={`${title} price from ${fullDate(first.t)} (${formatRs(first.price)}) to ${fullDate(last.t)} (${formatRs(last.price)})`}
                onMouseMove={onMove}
                onMouseLeave={() => setHover(null)}
                className="block cursor-crosshair select-none"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                  </linearGradient>
                </defs>
                {ticks.map((v) => (
                  <g key={v}>
                    <line x1={PAD.left} x2={PAD.left + plotW} y1={y(v)} y2={y(v)} stroke="rgba(67,10,18,0.08)" />
                    <text x={PAD.left - 8} y={y(v)} dy="0.35em" textAnchor="end" fontSize="11" fill="#85736a">
                      {axisRs(v)}
                    </text>
                  </g>
                ))}
                {dateLabels.map((p, i) => (
                  <text
                    key={p.t}
                    x={x(p.t)}
                    y={HEIGHT - 8}
                    textAnchor={i === 0 ? "start" : i === dateLabels.length - 1 ? "end" : "middle"}
                    fontSize="11"
                    fill="#85736a"
                  >
                    {shortDate(p.t)}
                  </text>
                ))}
                <path d={area} fill={`url(#${gradientId})`} />
                <path d={line} fill="none" stroke={color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
                {hover && (
                  <g>
                    <line x1={x(hover.t)} x2={x(hover.t)} y1={PAD.top} y2={PAD.top + plotH} stroke="rgba(67,10,18,0.25)" strokeDasharray="3 3" />
                    <circle cx={x(hover.t)} cy={y(hover.price)} r="4.5" fill="#fff" stroke={color} strokeWidth="2.5" />
                  </g>
                )}
              </svg>
              {tip && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-center shadow-md"
                  style={{ left: tip.left, top: tip.top - 10 }}
                >
                  <div className="text-sm font-semibold text-gray-900">{formatRs(hover.price)}</div>
                  <div className="text-xs text-gray-500">{fullDate(hover.t)}</div>
                </div>
              )}
            </>
          )
        )}
      </div>
    </div>
  )
}

const toPoints = (res) =>
  (res?.history || [])
    .map((r) => ({ t: new Date(r.effectiveDate).getTime(), price: Number(r.pricePerTola) }))
    .filter((p) => Number.isFinite(p.t) && p.price > 0)
    .sort((a, b) => a.t - b.t)

/** Silver and gold price charts with a shared date range. */
export default function PriceCharts({ refreshKey = 0 }) {
  const [range, setRange] = useState(90)
  const [data, setData] = useState(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    Promise.all([ApiService.getSilverPriceHistory({ limit: HISTORY_LIMIT }), ApiService.getGoldPriceHistory({ limit: HISTORY_LIMIT })])
      .then(([silver, gold]) => !cancelled && setData({ silver: toPoints(silver), gold: toPoints(gold) }))
      .catch((err) => !cancelled && setError(err.message || "Couldn't load the price history"))
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  return (
    <section className="mb-8" aria-label="Price charts">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900" style={{ fontFamily: "var(--wc-font-sans)" }}>
          Price trend
        </h2>
        <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => setRange(r.value)}
              aria-pressed={range === r.value}
              className={`rounded-md px-3 py-1 text-sm font-medium ${range === r.value ? "bg-primary text-primary-foreground" : "text-gray-600 hover:bg-gray-100"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {error ? (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      ) : !data ? (
        <p className="py-10 text-center text-sm text-gray-500">
          <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
          Loading charts...
        </p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <MetalChart title="Silver" color="#6b7280" points={data.silver} range={range} />
          <MetalChart title="Gold" color="#b8860b" points={data.gold} range={range} />
        </div>
      )}
    </section>
  )
}

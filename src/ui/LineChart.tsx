import { useState, type PointerEvent } from 'react'
import { num, shortDate } from './format'

interface Point {
  at: number
  value: number
}

const W = 340
const H = 170
const PAD = { left: 38, right: 14, top: 14, bottom: 24 }

function ticks(min: number, max: number): number[] {
  const raw = (max - min) / 3
  const size = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * size).find((s) => s >= raw) ?? raw
  const out: number[] = []
  for (let t = Math.ceil(min / step) * step; t <= max + 1e-9; t += step) out.push(Math.round(t * 100) / 100)
  return out
}

export function LineChart({ title, unit, points, target }: { title: string; unit: string; points: Point[]; target?: number | undefined }) {
  const [active, setActive] = useState<number | null>(null)
  const values = [...points.map((p) => p.value), ...(target === undefined ? [] : [target])]
  const spread = Math.max(Math.max(...values) - Math.min(...values), 2)
  const low = Math.max(0, Math.min(...values) - spread * 0.15)
  const high = Math.max(...values) + spread * 0.15
  const start = points[0]!.at
  const span = points.at(-1)!.at - start
  const x = (at: number) => (span ? PAD.left + ((at - start) / span) * (W - PAD.left - PAD.right) : W / 2)
  const y = (v: number) => H - PAD.bottom - ((v - low) / (high - low)) * (H - PAD.top - PAD.bottom)

  const track = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const at = ((e.clientX - box.left) / box.width) * W
    const near = points.reduce((best, p, i) => (Math.abs(x(p.at) - at) < Math.abs(x(points[best]!.at) - at) ? i : best), 0)
    setActive(near)
  }

  const shown = points[active ?? points.length - 1]!
  return (
    <figure className="chart">
      <figcaption>
        <b className="tnum">{num(shown.value)} {unit}</b>
        <span>{shortDate(shown.at)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${num(points[0]!.value)} to ${num(points.at(-1)!.value)} ${unit}`} onPointerMove={track} onPointerDown={track} onPointerLeave={() => setActive(null)}>
        {ticks(low, high).map((t) => (
          <g key={t}>
            <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end">{num(t)}</text>
          </g>
        ))}
        {target !== undefined && (
          <g>
            <line className="target" x1={PAD.left} x2={W - PAD.right} y1={y(target)} y2={y(target)} />
            <text x={W - PAD.right} y={y(target) - 5} textAnchor="end">Goal</text>
          </g>
        )}
        {active !== null && <line className="cross" x1={x(shown.at)} x2={x(shown.at)} y1={PAD.top} y2={H - PAD.bottom} />}
        <polyline points={points.map((p) => `${x(p.at)},${y(p.value)}`).join(' ')} />
        <circle cx={x(shown.at)} cy={y(shown.value)} r="5" />
        <text x={span ? PAD.left : W / 2} y={H - 6} textAnchor={span ? 'start' : 'middle'}>{shortDate(start)}</text>
        {span > 0 && <text x={W - PAD.right} y={H - 6} textAnchor="end">{shortDate(points.at(-1)!.at)}</text>}
      </svg>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th>Date</th><th>{title}</th></tr></thead>
          <tbody>{points.toReversed().map((p) => <tr key={p.at}><td>{shortDate(p.at)}</td><td className="tnum">{num(p.value)} {unit}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { formatCount } from './format'

export interface Series { name: string; className: string; values: (number | null)[] }

interface Props {
  label: string
  /** Спільна вісь X для всіх ліній: кількість відвідувачів. */
  xs: number[]
  series: Series[]
  format(value: number | null): string
  formatTick?: (value: number) => string
  maxY?: number
  horizontal?: { value: number; label: string }
  vertical?: { x: number; label: string }
  /** Точки, які треба виділити на першій лінії. */
  highlighted?: Set<number>
}

const HEIGHT = 300
const MARGIN = { top: 26, right: 34, bottom: 44, left: 56 }

function niceTicks(max: number, count: number): number[] {
  const rough = max / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough)!
  return Array.from({ length: Math.floor(max / step + 1e-9) + 1 }, (_, i) => i * step)
}

export function LineChart({ label, xs, series, format, formatTick = format, maxY, horizontal, vertical, highlighted }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [active, setActive] = useState<number>()

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !box.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, entry!.contentRect.width)))
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  const known = series.flatMap((s) => s.values).filter((v) => v !== null)
  const top = maxY ?? (Math.max(...known, horizontal?.value ?? 0) * 1.1 || 1)
  const right = xs.at(-1) ?? 1
  const x = (value: number) => MARGIN.left + (value / right) * (width - MARGIN.left - MARGIN.right)
  const y = (value: number) => HEIGHT - MARGIN.bottom - (value / top) * (HEIGHT - MARGIN.top - MARGIN.bottom)

  const path = (values: (number | null)[]) => values
    .map((value, i) => (value === null ? '' : `${i === 0 || values[i - 1] === null ? 'M' : 'L'}${x(xs[i]!).toFixed(1)},${y(value).toFixed(1)}`))
    .join('')

  function point(event: PointerEvent<SVGSVGElement>) {
    const at = ((event.clientX - event.currentTarget.getBoundingClientRect().left - MARGIN.left) / (width - MARGIN.left - MARGIN.right)) * right
    let nearest = 0
    xs.forEach((value, i) => { if (Math.abs(value - at) < Math.abs(xs[nearest]! - at)) nearest = i })
    setActive(nearest)
  }
  function step(event: KeyboardEvent) {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!move) return
    event.preventDefault()
    setActive(Math.min(xs.length - 1, Math.max(0, (active ?? (move > 0 ? -1 : xs.length)) + move)))
  }

  const index = active !== undefined && active < xs.length ? active : undefined
  const activeX = index === undefined ? 0 : x(xs[index]!)
  return (
    <figure className="chart">
      {series.length > 1 && (
        <ul className="legend">{series.map((s) => <li key={s.name}><i className={s.className} />{s.name}</li>)}</ul>
      )}
      <div className="plot" ref={box}>
        <svg width={width} height={HEIGHT} role="img" aria-label={`${label}. Стрілки ліворуч і праворуч показують значення`} tabIndex={0}
          onPointerMove={point} onPointerDown={point} onPointerLeave={() => setActive(undefined)} onBlur={() => setActive(undefined)} onKeyDown={step}>
          {niceTicks(top, 4).map((tick) => (
            <g key={tick} className="tick">
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} />
              <text x={MARGIN.left - 8} y={y(tick) + 4} textAnchor="end">{formatTick(tick)}</text>
            </g>
          ))}
          {niceTicks(right, width < 480 ? 3 : 6).map((tick) => (
            <text key={tick} className="x-label" x={x(tick)} y={HEIGHT - MARGIN.bottom + 18} textAnchor="middle">{formatCount(tick)}</text>
          ))}
          <text className="x-label" x={width - MARGIN.right} y={HEIGHT - 6} textAnchor="end">усього відвідувачів</text>
          {horizontal && (
            <g className="reference">
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(horizontal.value)} y2={y(horizontal.value)} />
              <text x={width - MARGIN.right} y={y(horizontal.value) - 6} textAnchor="end">{horizontal.label}</text>
            </g>
          )}
          {vertical && vertical.x <= right && (
            <g className="reference">
              <line x1={x(vertical.x)} x2={x(vertical.x)} y1={MARGIN.top - 8} y2={HEIGHT - MARGIN.bottom} />
              <text x={x(vertical.x) + (x(vertical.x) > width / 2 ? -6 : 6)} y={MARGIN.top - 2} textAnchor={x(vertical.x) > width / 2 ? 'end' : 'start'}>{vertical.label}</text>
            </g>
          )}
          {series.map((s) => <path key={s.name} className={`line ${s.className}`} d={path(s.values)} />)}
          {highlighted && xs.map((value, i) => highlighted.has(value) && series[0]!.values[i] !== null && (
            <circle key={value} className="highlight" cx={x(value)} cy={y(series[0]!.values[i]!)} r={5} />
          ))}
          {index !== undefined && (
            <g className="crosshair">
              <line x1={activeX} x2={activeX} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} />
              {series.map((s) => s.values[index] !== null && <circle key={s.name} className={s.className} cx={activeX} cy={y(s.values[index]!)} r={5} />)}
            </g>
          )}
        </svg>
        {index !== undefined && (
          <div className="tooltip" role="status" style={activeX > width / 2 ? { right: width - activeX + 12 } : { left: activeX + 12 }}>
            <p>Відвідувачів: {formatCount(xs[index]!)}</p>
            {series.map((s) => <p key={s.name}><i className={s.className} /><strong>{format(s.values[index]!)}</strong> {s.name}</p>)}
          </div>
        )}
      </div>
      <details>
        <summary>Показати таблицею</summary>
        <div className="scroll">
          <table>
            <thead><tr><th>Відвідувачів</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
            <tbody>{xs.map((value, i) => <tr key={value}><td>{formatCount(value)}</td>{series.map((s) => <td key={s.name}>{format(s.values[i]!)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

/** Статистика A/B-тесту. Усі ділення на нуль повертають null, а не NaN. */

export const ALPHA = 0.05

/** Доповняльна функція помилок. Наближення Чебишова, відносна похибка до 1,2·10⁻⁷. */
export function erfc(x: number): number {
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const polynomial = [0.17087277, -0.82215223, 1.48851587, -1.13520398, 0.27886807, -0.18628806, 0.09678418, 0.37409196, 1.00002368, -1.26551223]
    .reduce((sum, coefficient) => sum * t + coefficient, 0)
  const value = t * Math.exp(-z * z + polynomial)
  return x >= 0 ? value : 2 - value
}

export interface Group { visitors: number; conversions: number }

export interface Comparison {
  rateA: number | null
  rateB: number | null
  /** Відносний приріст B до A: 0,4 означає +40%. */
  uplift: number | null
  z: number | null
  pValue: number | null
}

const divide = (a: number, b: number) => (b === 0 ? null : a / b)

export function compare(a: Group, b: Group): Comparison {
  const rateA = divide(a.conversions, a.visitors)
  const rateB = divide(b.conversions, b.visitors)
  if (rateA === null || rateB === null) return { rateA, rateB, uplift: null, z: null, pValue: null }

  const pooled = (a.conversions + b.conversions) / (a.visitors + b.visitors)
  const error = Math.sqrt(pooled * (1 - pooled) * (1 / a.visitors + 1 / b.visitors))
  // error = 0, коли не купив ніхто або купили всі: порівнювати нічого.
  const z = divide(rateB - rateA, error)
  return {
    rateA,
    rateB,
    uplift: divide(rateB - rateA, rateA),
    z,
    pValue: z === null ? null : erfc(Math.abs(z) / Math.SQRT2),
  }
}

/** Скільки відвідувачів потрібно на кожну версію (рівень 95%, потужність 80%). */
export function sampleSize(p1: number, p2: number): number | null {
  if (p1 === p2 || [p1, p2].some((p) => !(p >= 0 && p <= 1))) return null
  const mean = (p1 + p2) / 2
  const root = 1.96 * Math.sqrt(2 * mean * (1 - mean)) + 0.8416 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))
  return Math.ceil(root ** 2 / (p2 - p1) ** 2)
}

export type Verdict = 'замало даних' | 'значуща' | 'невідомо'

/** Порядок важливий: до запланованого розміру p-value не має значення. */
export function verdict(a: Group, b: Group, planned: number): Verdict {
  if (Math.min(a.visitors, b.visitors) < planned) return 'замало даних'
  const { pValue } = compare(a, b)
  return pValue !== null && pValue < ALPHA ? 'значуща' : 'невідомо'
}

import { mulberry32 } from './random'
import { ALPHA, compare, type Group } from './stats'

export interface Traffic {
  visitors: number
  /** Справжні конверсії, від 0 до 1. */
  rateA: number
  rateB: number
  seed: number
}

export interface Snapshot { a: Group; b: Group }

/**
 * Відвідувачі йдуть по черзі: A, B, A, B. За випадкового поділу одна з груп майже завжди
 * була б трохи меншою за план, і рівно запланований трафік давав би «Замало даних».
 */
function* visit(random: () => number, visitors: number, rateA: number, rateB: number): Generator<Snapshot> {
  const a = { visitors: 0, conversions: 0 }
  const b = { visitors: 0, conversions: 0 }
  for (let i = 0; i < visitors; i++) {
    const [group, rate] = i % 2 === 0 ? [a, rateA] : [b, rateB]
    group.visitors++
    if (random() < rate) group.conversions++
    yield { a, b }
  }
}

const copy = ({ a, b }: Snapshot): Snapshot => ({ a: { ...a }, b: { ...b } })

export interface SimulationResult extends Snapshot {
  /** Проміжні стани для графіка, останній збігається з підсумком. */
  history: Snapshot[]
}

export function simulate({ visitors, rateA, rateB, seed }: Traffic, points = 80): SimulationResult {
  const every = Math.max(2, Math.ceil(visitors / points / 2) * 2)
  const history: Snapshot[] = []
  let last: Snapshot = { a: { visitors: 0, conversions: 0 }, b: { visitors: 0, conversions: 0 } }
  let count = 0
  for (const state of visit(mulberry32(seed), visitors, rateA, rateB)) {
    last = state
    if (++count % every === 0 || count === visitors) history.push(copy(state))
  }
  return { ...copy(last), history }
}

/** Приховані конверсії для гри «вгадай»: від 2% до 12%, залежать лише від seed. */
export function hiddenRates(seed: number): { rateA: number; rateB: number } {
  // Інша послідовність, ніж у відвідувачів, щоб числа не були пов'язані між собою.
  const random = mulberry32(seed ^ 0x5bd1e995)
  const rate = () => Math.round(20 + random() * 100) / 1000
  return { rateA: rate(), rateB: rate() }
}

export const PEEK_EVERY = 100

export interface Peek { visitors: number; pValue: number | null; win: boolean }

const isWin = (pValue: number | null) => pValue !== null && pValue < ALPHA

/** Один A/A-тест: версії однакові, тож кожна «перемога» хибна. */
export function peekOnce(visitors: number, rate: number, seed: number): Peek[] {
  const peeks: Peek[] = []
  let count = 0
  for (const { a, b } of visit(mulberry32(seed), visitors, rate, rate)) {
    if (++count % PEEK_EVERY !== 0) continue
    const { pValue } = compare(a, b)
    peeks.push({ visitors: count, pValue, win: isWin(pValue) })
  }
  return peeks
}

export interface PeekSeries {
  runs: number
  /** Скільки тестів показали «перемогу», якщо дивитися лише раз, у кінці. */
  winsAtEnd: number
  /** Скільки показали її хоча б під час однієї з перевірок. */
  winsEver: number
}

export function peekSeries(runs: number, visitors: number, rate: number, seed: number): PeekSeries {
  const random = mulberry32(seed)
  const series = { runs, winsAtEnd: 0, winsEver: 0 }
  for (let run = 0; run < runs; run++) {
    // Тут без генератора-функції: це до десяти мільйонів кроків, і так помітно швидше.
    let conversionsA = 0
    let conversionsB = 0
    let ever = false
    let last = false
    for (let i = 1; i <= visitors; i++) {
      const bought = random() < rate ? 1 : 0
      if (i % 2 === 1) conversionsA += bought
      else conversionsB += bought
      if (i % PEEK_EVERY === 0) {
        last = isWin(compare({ visitors: i / 2, conversions: conversionsA }, { visitors: i / 2, conversions: conversionsB }).pValue)
        ever ||= last
      }
    }
    if (ever) series.winsEver++
    if (last) series.winsAtEnd++
  }
  return series
}

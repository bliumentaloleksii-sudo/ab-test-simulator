import { describe, expect, it } from 'vitest'
import { mulberry32 } from './random'
import { hiddenRates, peekOnce, peekSeries, simulate } from './simulation'

const traffic = { visitors: 4426, rateA: 0.05, rateB: 0.07, seed: 42 }

describe('повторюваність', () => {
  it('той самий seed дає той самий результат, інший seed інший', () => {
    expect(simulate(traffic)).toEqual(simulate(traffic))
    expect(simulate({ ...traffic, seed: 43 })).not.toEqual(simulate(traffic))
  })
  it('mulberry32 дає числа від 0 до 1 із середнім близько 0,5', () => {
    const random = mulberry32(7)
    const values = Array.from({ length: 20000 }, random)
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true)
    expect(values.reduce((a, b) => a + b) / values.length).toBeCloseTo(0.5, 1)
  })
})

describe('трафік', () => {
  it('поділено рівно навпіл, непарний відвідувач іде до A', () => {
    expect(simulate(traffic)).toMatchObject({ a: { visitors: 2213 }, b: { visitors: 2213 } })
    expect(simulate({ ...traffic, visitors: 7 })).toMatchObject({ a: { visitors: 4 }, b: { visitors: 3 } })
  })
  it('на великому трафіку конверсія наближається до заданої', () => {
    const { a, b } = simulate({ ...traffic, visitors: 200000 })
    expect(a.conversions / a.visitors).toBeCloseTo(0.05, 2)
    expect(b.conversions / b.visitors).toBeCloseTo(0.07, 2)
  })
  it('межі: ніхто, усі, жодного відвідувача', () => {
    const { a, b } = simulate({ visitors: 100, rateA: 0, rateB: 1, seed: 1 })
    expect([a.conversions, b.conversions]).toEqual([0, 50])
    expect(simulate({ ...traffic, visitors: 0 })).toMatchObject({ a: { visitors: 0 }, history: [] })
  })
  it('графік закінчується підсумком', () => {
    const { a, b, history } = simulate(traffic)
    expect(history.at(-1)).toEqual({ a, b })
    expect(history.length).toBeLessThanOrEqual(81)
  })
})

it('приховані конверсії залежать лише від seed і лежать у межах 2–12%', () => {
  expect(hiddenRates(5)).toEqual(hiddenRates(5))
  for (let seed = 0; seed < 500; seed++) {
    for (const rate of Object.values(hiddenRates(seed))) {
      expect(rate).toBeGreaterThanOrEqual(0.02)
      expect(rate).toBeLessThanOrEqual(0.12)
    }
  }
})

describe('підглядання', () => {
  it('перевіряє кожні 100 відвідувачів', () => {
    expect(peekOnce(1050, 0.05, 1).map((p) => p.visitors)).toEqual([100, 200, 300, 400, 500, 600, 700, 800, 900, 1000])
  })
  it('один погляд помиляється приблизно в 5% тестів, двадцять поглядів у кілька разів частіше', () => {
    const { runs, winsAtEnd, winsEver } = peekSeries(1000, 2000, 0.05, 1)
    expect(winsAtEnd / runs).toBeGreaterThan(0.02)
    expect(winsAtEnd / runs).toBeLessThan(0.08)
    expect(winsEver / runs).toBeGreaterThan(0.18)
    expect(winsEver / runs).toBeLessThan(0.32)
  })
})

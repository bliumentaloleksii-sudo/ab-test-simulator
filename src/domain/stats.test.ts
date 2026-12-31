import { describe, expect, it } from 'vitest'
import { compare, erfc, sampleSize, verdict } from './stats'

const group = (conversions: number, visitors: number) => ({ conversions, visitors })
const near = (actual: number | null, expected: number) => expect(Math.abs(actual! - expected)).toBeLessThan(0.001)

describe('контрольні приклади з ТЗ', () => {
  it('50 і 70 з 1000', () => {
    const { z, pValue, uplift } = compare(group(50, 1000), group(70, 1000))
    near(z, 1.883)
    near(pValue, 0.0597)
    near(uplift, 0.4)
  })
  it('250 і 350 з 5000', () => {
    const { z, pValue } = compare(group(250, 5000), group(350, 5000))
    near(z, 4.211)
    expect(pValue).toBeLessThan(0.001)
  })
  it('для 5% і 7% потрібно 2213 на версію', () => expect(sampleSize(0.05, 0.07)).toBe(2213))
})

it('erfc збігається з табличними значеннями', () => {
  for (const [x, value] of [[0, 1], [0.5, 0.4795001222], [1, 0.1572992070], [2, 0.0046777350], [-1, 1.8427007929]] as const) {
    expect(Math.abs(erfc(x) - value)).toBeLessThan(3e-7)
  }
})

describe('ділення на нуль', () => {
  it('без відвідувачів немає жодного показника', () => {
    expect(compare(group(0, 0), group(0, 0))).toEqual({ rateA: null, rateB: null, uplift: null, z: null, pValue: null })
  })
  it('ніхто не купив: конверсія є, p-value немає', () => {
    expect(compare(group(0, 100), group(0, 100))).toEqual({ rateA: 0, rateB: 0, uplift: null, z: null, pValue: null })
  })
  it('купили всі', () => expect(compare(group(9, 9), group(9, 9)).pValue).toBeNull())
  it('A без конверсій: приріст порахувати не можна, p-value можна', () => {
    const result = compare(group(0, 1000), group(20, 1000))
    expect(result.uplift).toBeNull()
    expect(result.pValue).toBeLessThan(0.001)
  })
  it('нульовий ефект або неможлива конверсія не мають розміру вибірки', () => {
    expect(sampleSize(0.05, 0.05)).toBeNull()
    expect(sampleSize(0.99, 1.02)).toBeNull()
    expect(sampleSize(Number.NaN, 0.1)).toBeNull()
  })
})

describe('висновок', () => {
  it('до плану навіть переконлива різниця означає «замало даних»', () => {
    expect(verdict(group(250, 5000), group(350, 5000), 5001)).toBe('замало даних')
  })
  it('план порівнюється з меншою групою', () => {
    expect(verdict(group(250, 5000), group(350, 4999), 5000)).toBe('замало даних')
  })
  it('після плану залежить від p-value', () => {
    expect(verdict(group(250, 5000), group(350, 5000), 5000)).toBe('значуща')
    expect(verdict(group(50, 1000), group(70, 1000), 1000)).toBe('невідомо')
    expect(verdict(group(0, 1000), group(0, 1000), 1000)).toBe('невідомо')
  })
})

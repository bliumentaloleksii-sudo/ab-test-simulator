import { expect, it } from 'vitest'
import { checkTraffic, DEFAULT_SETUP, isSetup, parseNumber, plannedSize } from './setup'

const form = DEFAULT_SETUP.traffic
const errorsOf = (patch: Partial<typeof form>) => Object.keys(checkTraffic({ ...form, ...patch }).errors)

it('читає число з комою, крапкою та пробілами', () => {
  expect(['5,5', '5.5', ' 4 426 ', '', 'п’ять', '1e3'].map(parseNumber)).toEqual([5.5, 5.5, 4426, null, null, null])
})
it('початкові налаштування рівно покривають план', () => {
  expect(plannedSize(form)).toBe(2213)
  expect(checkTraffic(form).ready).toEqual({ planned: 2213, traffic: { visitors: 4426, rateA: 0.05, rateB: 0.07, seed: 42 } })
  expect(isSetup(DEFAULT_SETUP)).toBe(true)
})
it('називає поле з помилкою', () => {
  expect(errorsOf({ effect: '0' })).toEqual(['effect'])
  expect(errorsOf({ base: '99', effect: '2' })).toEqual(['effect'])
  expect(errorsOf({ visitors: '10,5' })).toEqual(['visitors'])
  expect(errorsOf({ rateA: '120', seed: '-1' })).toEqual(['seed', 'rateA'])
})
it('у випадковому режимі власні конверсії не перевіряються й не використовуються', () => {
  const { errors, ready } = checkTraffic({ ...form, mode: 'випадкові', rateA: '' })
  expect(errors).toEqual({})
  expect(ready!.traffic.rateA).toBeGreaterThanOrEqual(0.02)
})
it('відкидає збережене неправильної форми', () => {
  expect(isSetup({ ...DEFAULT_SETUP, a: { ...DEFAULT_SETUP.a, buttonColor: 'red;}' } })).toBe(false)
  expect(isSetup({ ...DEFAULT_SETUP, traffic: { ...form, seed: 42 } })).toBe(false)
})

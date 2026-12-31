import { hiddenRates, type Traffic } from './simulation'
import { sampleSize } from './stats'

export interface Version {
  title: string
  subtitle: string
  buttonText: string
  buttonColor: string
  fields: number
}

/** Значення полів зберігаються як текст: так можна стерти число й надрукувати нове. */
export interface TrafficForm {
  base: string
  effect: string
  visitors: string
  mode: 'власні' | 'випадкові'
  rateA: string
  rateB: string
  concealed: boolean
  seed: string
}

export interface Setup { a: Version; b: Version; traffic: TrafficForm }

export const MAX_FIELDS = 6
export const MAX_VISITORS = 1_000_000

export const DEFAULT_SETUP: Setup = {
  a: { title: 'Англійська для роботи', subtitle: 'Заняття двічі на тиждень у малій групі', buttonText: 'Записатися', buttonColor: '#1f5fbf', fields: 4 },
  b: { title: 'Заговоріть на роботі англійською', subtitle: 'Перше заняття безкоштовне', buttonText: 'Спробувати безкоштовно', buttonColor: '#c2410c', fields: 2 },
  traffic: { base: '5', effect: '2', visitors: '4426', mode: 'власні', rateA: '5', rateB: '7', concealed: false, seed: '42' },
}

/** Приймає і крапку, і кому. Порожній або зіпсований текст дає null. */
export function parseNumber(text: string): number | null {
  const clean = text.replace(/[\s\u00a0]/g, '').replace(',', '.')
  return /^-?\d+(\.\d+)?$/.test(clean) ? Number(clean) : null
}

export type TrafficErrors = Partial<Record<keyof TrafficForm, string>>

const percent = (text: string) => {
  const value = parseNumber(text)
  return value !== null && value >= 0 && value <= 100 ? value / 100 : null
}

/** Запланований розмір на версію або null, якщо базову конверсію чи ефект задано неправильно. */
export function plannedSize(form: TrafficForm): number | null {
  const base = percent(form.base)
  const effect = percent(form.effect)
  return base === null || effect === null ? null : sampleSize(base, base + effect)
}

export function checkTraffic(form: TrafficForm): { errors: TrafficErrors; ready?: { traffic: Traffic; planned: number } } {
  const errors: TrafficErrors = {}
  const base = percent(form.base)
  const effect = percent(form.effect)
  if (base === null) errors.base = 'Введіть число від 0 до 100'
  if (effect === null || effect === 0) errors.effect = 'Введіть число, більше за 0'
  else if (base !== null && base + effect > 1) errors.effect = 'Разом із базовою конверсією виходить понад 100%'

  const visitors = parseNumber(form.visitors)
  if (visitors === null || !Number.isInteger(visitors) || visitors < 2 || visitors > MAX_VISITORS) {
    errors.visitors = 'Введіть ціле число від 2 до 1 000 000'
  }
  const seed = parseNumber(form.seed)
  if (seed === null || !Number.isInteger(seed) || seed < 0 || seed > 2 ** 32 - 1) errors.seed = 'Введіть ціле число від 0 до 4 294 967 295'

  const own = form.mode === 'власні'
  const rateA = percent(form.rateA)
  const rateB = percent(form.rateB)
  if (own && rateA === null) errors.rateA = 'Введіть число від 0 до 100'
  if (own && rateB === null) errors.rateB = 'Введіть число від 0 до 100'

  const planned = plannedSize(form)
  if (Object.keys(errors).length > 0 || planned === null) return { errors }
  const rates = own ? { rateA: rateA!, rateB: rateB! } : hiddenRates(seed!)
  return { errors, ready: { traffic: { visitors: visitors!, seed: seed!, ...rates }, planned } }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isVersion = (v: unknown) => isRecord(v) && ['title', 'subtitle', 'buttonText'].every((k) => typeof v[k] === 'string') &&
  typeof v.buttonColor === 'string' && /^#[0-9a-f]{6}$/i.test(v.buttonColor) &&
  Number.isInteger(v.fields) && Number(v.fields) >= 0 && Number(v.fields) <= MAX_FIELDS

export const isSetup = (v: unknown): v is Setup =>
  isRecord(v) && isVersion(v.a) && isVersion(v.b) && isRecord(v.traffic) &&
  ['base', 'effect', 'visitors', 'rateA', 'rateB', 'seed'].every((k) => typeof (v.traffic as Record<string, unknown>)[k] === 'string') &&
  typeof v.traffic.concealed === 'boolean' && (v.traffic.mode === 'власні' || v.traffic.mode === 'випадкові')

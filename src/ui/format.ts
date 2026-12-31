const number = (digits: number) => new Intl.NumberFormat('uk-UA', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const whole = number(0)
const two = number(2)
const three = number(3)

export const DASH = '—'
export const formatCount = (value: number) => whole.format(value)
export const formatPercent = (value: number | null, digits = 2) => (value === null ? DASH : `${number(digits).format(value * 100)}%`)
export const formatSigned = (value: number | null) => (value === null ? DASH : `${value > 0 ? '+' : value < 0 ? '−' : ''}${number(1).format(Math.abs(value * 100))}%`)
export const formatTwo = (value: number) => two.format(value)
export const formatDecimal = (value: number | null) => (value === null ? DASH : three.format(value).replace('-', '−'))
export const formatPValue = (value: number | null) => (value !== null && value < 0.001 ? '< 0,001' : formatDecimal(value))

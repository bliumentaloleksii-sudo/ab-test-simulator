import { useMemo, useState } from 'react'
import { parseNumber } from '../domain/setup'
import { PEEK_EVERY, peekOnce, peekSeries, type PeekSeries } from '../domain/simulation'
import { ALPHA } from '../domain/stats'
import { DASH, formatCount, formatPercent, formatPValue, formatTwo } from './format'
import { LineChart } from './LineChart'
import { NumberField } from './NumberField'

const RUNS = 1000
const MAX_VISITORS = 10_000

export function PeekScreen() {
  const [rateText, setRateText] = useState('5')
  const [visitorsText, setVisitorsText] = useState('2000')
  const [seed, setSeed] = useState(1)
  const [series, setSeries] = useState<PeekSeries & { key: string }>()

  const rate = parseNumber(rateText)
  const visitors = parseNumber(visitorsText)
  const rateOk = rate !== null && rate > 0 && rate < 100
  const visitorsOk = visitors !== null && visitors >= PEEK_EVERY && visitors <= MAX_VISITORS && visitors % PEEK_EVERY === 0
  const ready = rateOk && visitorsOk
  const key = `${rate} ${visitors}`

  const peeks = useMemo(() => (ready ? peekOnce(visitors, rate / 100, seed) : []), [ready, visitors, rate, seed])
  const firstWin = peeks.find((p) => p.win)
  const bars = series?.key === key && [
    { label: 'Подивилися один раз, у кінці', wins: series.winsAtEnd, bad: false },
    { label: `Підглядали кожні ${PEEK_EVERY} відвідувачів і зупинилися б на першій «перемозі»`, wins: series.winsEver, bad: true },
  ]

  return (
    <div className="peek">
      <section>
        <h2>Чому не можна підглядати</h2>
        <p>Тут обидві версії однакові (A/A-тест), тому будь-яка «перемога» хибна. Подивіться, як часто вона з'являється, якщо перевіряти p-value після кожних {PEEK_EVERY} відвідувачів.</p>
        <div className="controls">
          <NumberField id="peek-rate" label="Конверсія обох версій" suffix="%" value={rateText} onChange={setRateText}
            error={rateOk ? undefined : 'Введіть число між 0 і 100'} />
          <NumberField id="peek-visitors" label="Відвідувачів разом" value={visitorsText} onChange={setVisitorsText}
            error={visitorsOk ? undefined : `Кратне ${PEEK_EVERY}, до ${formatCount(MAX_VISITORS)}`} />
        </div>
      </section>

      {ready && (
        <section>
          <h2>Один тест</h2>
          <p role="status">
            {firstWin
              ? <>На {formatCount(firstWin.visitors)}-му відвідувачі p-value впало до {formatPValue(firstWin.pValue)}. Хто підглядав, оголосив би «перемогу», хоча версії однакові.</>
              : <>Цього разу хибної «перемоги» не було: p-value жодного разу не впало нижче за 0,05. Запустіть наступний тест.</>}
          </p>
          <div className="controls"><button className="secondary" style={{ marginTop: 0 }} onClick={() => setSeed(seed + 1)}>Наступний тест (seed {seed + 1})</button></div>
          <LineChart label="p-value під час A/A-тесту" xs={peeks.map((p) => p.visitors)}
            series={[{ name: 'p-value', className: 'P', values: peeks.map((p) => p.pValue) }]}
            format={(v) => (v === null ? DASH : formatPValue(v))} formatTick={formatTwo} maxY={1} horizontal={{ value: ALPHA, label: 'межа 0,05' }}
            highlighted={new Set(peeks.filter((p) => p.win).map((p) => p.visitors))} />
        </section>
      )}

      {ready && (
        <section>
          <h2>{formatCount(RUNS)} тестів поспіль</h2>
          <p>Один запуск нічого не доводить. Серія показує, як часто помиляються обидва підходи.</p>
          {bars && (
            <div className="bars" role="status">
              {bars.map(({ label, wins, bad }) => (
                <div key={label}>
                  <p><strong>{formatPercent(wins / RUNS, 1)}</strong> хибних «перемог»</p>
                  <div className={bad ? 'bar bad' : 'bar'} style={{ width: `${(100 * wins) / RUNS}%` }} />
                  <p>{label}</p>
                </div>
              ))}
              <p>Висновок: порахуйте розмір до запуску й дивіться на p-value лише тоді, коли його досягнуто.</p>
            </div>
          )}
          <button className="primary" onClick={() => setSeries({ ...peekSeries(RUNS, visitors, rate / 100, seed), key })}>Запустити {formatCount(RUNS)} тестів</button>
        </section>
      )}
    </div>
  )
}

import { useState } from 'react'
import type { SimulationResult, Traffic } from '../domain/simulation'
import { compare, verdict } from '../domain/stats'
import { DASH, formatCount, formatDecimal, formatPercent, formatPValue, formatSigned } from './format'
import { LineChart } from './LineChart'

export interface TestRun { traffic: Traffic; planned: number; hidden: boolean; result: SimulationResult }

function Conclusion({ planned, result: { a, b } }: TestRun) {
  const { rateA, rateB, pValue } = compare(a, b)
  const outcome = verdict(a, b, planned)
  if (outcome === 'замало даних') {
    const missing = planned - Math.min(a.visitors, b.visitors)
    return <><h2>Замало даних, не зупиняй тест</h2><p>До плану бракує {formatCount(missing)} відвідувачів на версію. Поки їх немає, p-value ще стрибає, і вірити йому зарано.</p></>
  }
  if (outcome === 'значуща') {
    return <><h2>Різниця значуща: краща версія {rateB! > rateA! ? 'B' : 'A'}</h2><p>Якби версії були однакові, така різниця траплялася б рідше ніж у 5 тестах зі 100. Це сильний доказ, але не гарантія.</p></>
  }
  return <><h2>Не можна сказати, що одна версія краща</h2><p>{pValue === null ? 'Порівнювати нічого: обидві версії дали однаковий крайній результат.' : 'Таку різницю легко пояснити випадковістю. Це не доводить, що версії однакові: можливо, ефект менший за той, на який розраховано тест.'}</p></>
}

export function ResultScreen({ run }: { run: TestRun }) {
  const { traffic, planned, hidden, result: { a, b, history } } = run
  const [revealed, setRevealed] = useState(!hidden)
  const stats = compare(a, b)
  return (
    <div className="result">
      <section className="conclusion" aria-label="Висновок"><Conclusion {...run} /></section>
      <div className="numbers">
        <table className="versions">
          <thead><tr><th><span className="visually-hidden">Показник</span></th><th><i className="A" />Версія A</th><th><i className="B" />Версія B</th></tr></thead>
          <tbody>
            <tr><th>Відвідувачі</th><td>{formatCount(a.visitors)}</td><td>{formatCount(b.visitors)}</td></tr>
            <tr><th>Конверсії</th><td>{formatCount(a.conversions)}</td><td>{formatCount(b.conversions)}</td></tr>
            <tr className="big"><th>CVR</th><td>{formatPercent(stats.rateA)}</td><td>{formatPercent(stats.rateB)}</td></tr>
            <tr><th>Справжня конверсія</th>
              {revealed ? <><td>{formatPercent(traffic.rateA)}</td><td>{formatPercent(traffic.rateB)}</td></>
                : <td colSpan={2}><button className="secondary" onClick={() => setRevealed(true)}>Показати</button></td>}</tr>
          </tbody>
        </table>
        <dl>
          <div><dt>Відносний приріст B</dt><dd>{formatSigned(stats.uplift)}</dd></div>
          <div><dt>p-value</dt><dd>{formatPValue(stats.pValue)}</dd></div>
          <div><dt>z</dt><dd>{formatDecimal(stats.z)}</dd></div>
          <div><dt>План на версію</dt><dd>{formatCount(planned)}</dd></div>
          <div><dt>Seed</dt><dd>{traffic.seed}</dd></div>
        </dl>
      </div>
      <section>
        <h2>Як змінювалася конверсія</h2>
        <p>На початку лінії скачуть, бо даних мало. Саме тоді найлегше помилитися.</p>
        {history.length > 0 ? (
          <LineChart label="Накопичена конверсія версій A і B" xs={history.map((h) => h.a.visitors + h.b.visitors)}
            series={[
              { name: 'Версія A', className: 'A', values: history.map((h) => compare(h.a, h.b).rateA) },
              { name: 'Версія B', className: 'B', values: history.map((h) => compare(h.a, h.b).rateB) },
            ]}
            format={(v) => (v === null ? DASH : formatPercent(v, 1))} vertical={{ x: planned * 2, label: 'план' }} />
        ) : <p>{DASH}</p>}
      </section>
    </div>
  )
}

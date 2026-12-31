import { useState, type KeyboardEvent } from 'react'
import { checkTraffic, DEFAULT_SETUP, isSetup, type Setup } from '../domain/setup'
import { simulate } from '../domain/simulation'
import { loadList, saveList } from '../storage/listStore'
import { DamageNotice } from './DamageNotice'
import { PeekScreen } from './PeekScreen'
import { ResultScreen, type TestRun } from './ResultScreen'
import { TrafficScreen } from './TrafficScreen'
import { VersionEditor } from './VersionEditor'
import './styles.css'

export const SETUP_KEY = 'ab-test.setup'

const TABS = { versions: 'Версії', traffic: 'Трафік', result: 'Результат', peek: 'Підглядання' } as const
type Tab = keyof typeof TABS
const TAB_KEYS = Object.keys(TABS) as Tab[]

export function App() {
  // Сховище розраховане на список, тож налаштування лежать у ньому єдиним записом.
  const [saved] = useState(() => loadList(SETUP_KEY, isSetup))
  const [setup, setSetup] = useState(saved.items[0] ?? DEFAULT_SETUP)
  const [saveFailed, setSaveFailed] = useState(false)
  const [tab, setTab] = useState<Tab>('versions')
  const [run, setRun] = useState<TestRun>()

  function update(patch: Partial<Setup>) {
    const next = { ...setup, ...patch }
    setSetup(next)
    setSaveFailed(!saveList(SETUP_KEY, [next]))
  }

  function start() {
    const { ready } = checkTraffic(setup.traffic)
    if (!ready) return
    setRun({ ...ready, hidden: setup.traffic.concealed || setup.traffic.mode === 'випадкові', result: simulate(ready.traffic) })
    setTab('result')
  }

  function moveTab(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    const next = TAB_KEYS[(TAB_KEYS.indexOf(tab) + step + TAB_KEYS.length) % TAB_KEYS.length]!
    setTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }

  return (
    <div className="page">
      <header>
        <h1>Симулятор A/B-тестів</h1>
        <p className="lead">Дві версії сторінки, віртуальні відвідувачі та чесна відповідь: різниця справжня чи випадкова.</p>
      </header>
      <DamageNotice name="Налаштування" damage={saved.damage} />
      {saveFailed && <div className="notice" role="alert"><p>Браузер не зберіг зміни. Після перезавантаження вони зникнуть.</p></div>}
      <div className="tabs" role="tablist" aria-label="Екрани" onKeyDown={moveTab}>
        {TAB_KEYS.map((key) => (
          <button key={key} id={`tab-${key}`} role="tab" aria-selected={tab === key} aria-controls="sheet" tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{TABS[key]}</button>
        ))}
      </div>
      <main className="sheet" id="sheet" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'versions' && (
          <>
            <div className="versions-grid">
              <VersionEditor name="A" version={setup.a} onChange={(a) => update({ a })} />
              <VersionEditor name="B" version={setup.b} onChange={(b) => update({ b })} />
            </div>
            <p className="footnote">Симулятор не оцінює вигляд сторінок. Хто купить, визначає лише справжня конверсія, яку ви задасте на екрані «Трафік».</p>
            <button className="primary" onClick={() => setTab('traffic')}>Далі: трафік</button>
          </>
        )}
        {tab === 'traffic' && <TrafficScreen form={setup.traffic} onChange={(traffic) => update({ traffic })} onRun={start} />}
        {tab === 'result' && (run ? <ResultScreen key={JSON.stringify(run.traffic)} run={run} /> : (
          <div className="empty">
            <h2>Тест ще не запущено</h2>
            <p>Задайте план і трафік, а потім натисніть «Запустити тест».</p>
            <button className="primary" onClick={() => setTab('traffic')}>Перейти до трафіку</button>
          </div>
        ))}
        {tab === 'peek' && <PeekScreen />}
      </main>
    </div>
  )
}

import { useState } from 'react'
import { checkTraffic, plannedSize, type TrafficForm } from '../domain/setup'
import { formatCount } from './format'
import { NumberField } from './NumberField'

interface Props { form: TrafficForm; onChange(form: TrafficForm): void; onRun(): void }

export function TrafficScreen({ form, onChange, onRun }: Props) {
  const [tried, setTried] = useState(false)
  const { errors, ready } = checkTraffic(form)
  const planned = plannedSize(form)
  const set = (patch: Partial<TrafficForm>) => onChange({ ...form, ...patch })
  const field = (key: 'base' | 'effect' | 'visitors' | 'rateA' | 'rateB' | 'seed') =>
    ({ id: key, value: form[key], error: errors[key], onChange: (value: string) => set({ [key]: value }) })

  function run() {
    setTried(true)
    if (ready) onRun()
    else document.getElementById(Object.keys(errors)[0]!)?.focus()
  }

  return (
    <form className="traffic" onSubmit={(e) => { e.preventDefault(); run() }} noValidate>
      <section>
        <h2>План до запуску</h2>
        <p>Скільки людей потрібно, вирішують до тесту, а не під час нього.</p>
        <div className="pair">
          <NumberField {...field('base')} label="Базова конверсія" suffix="%" hint="Скільки купує зараз" />
          <NumberField {...field('effect')} label="Мінімальний ефект" suffix="в. п." hint="Відсоткові пункти: з 5% до 7% це 2" />
        </div>
        <p className="planned" role="status">
          {planned === null ? 'Заповніть обидва поля, щоб побачити план.' : <><strong>{formatCount(planned)}</strong> відвідувачів на кожну версію, разом {formatCount(planned * 2)}</>}
        </p>
      </section>
      <section>
        <h2>Віртуальний трафік</h2>
        <NumberField {...field('visitors')} label="Відвідувачів разом" hint="Діляться по черзі: A, B, A, B" />
        {planned !== null && form.visitors !== String(planned * 2) && (
          <button type="button" className="secondary" onClick={() => set({ visitors: String(planned * 2) })}>Взяти за планом: {formatCount(planned * 2)}</button>
        )}
        <div className="pair seed">
          <NumberField {...field('seed')} label="Seed" hint="Той самий seed повторює результат" />
          <button type="button" className="secondary" onClick={() => set({ seed: String(Math.floor(Math.random() * 1_000_000)) })}>Новий seed</button>
        </div>
      </section>
      <section>
        <h2>Справжня конверсія</h2>
        <p>У житті її ніхто не знає. Симулятор теж не знає, яка сторінка краща: вигляд версій на результат не впливає, лише ці числа.</p>
        <fieldset>
          <legend>Звідки взяти числа</legend>
          <label><input type="radio" name="mode" checked={form.mode === 'власні'} onChange={() => set({ mode: 'власні' })} /> Задам сам</label>
          <label><input type="radio" name="mode" checked={form.mode === 'випадкові'} onChange={() => set({ mode: 'випадкові' })} /> Випадкові та приховані</label>
        </fieldset>
        {form.mode === 'випадкові'
          ? <p className="hint">Дві конверсії від 2% до 12% визначить seed. Відкрити їх можна буде на екрані результату.</p>
          : (
            <>
              {form.concealed ? <p className="hint">Числа приховано. Можна дати вгадувати комусь іншому.</p> : (
                <div className="pair">
                  <NumberField {...field('rateA')} label="Версія A" suffix="%" />
                  <NumberField {...field('rateB')} label="Версія B" suffix="%" />
                </div>
              )}
              <label className="check"><input type="checkbox" checked={form.concealed} onChange={(e) => set({ concealed: e.target.checked })} /> Сховати числа</label>
            </>
          )}
      </section>
      <div className="run">
        <button className="primary">Запустити тест</button>
        {tried && !ready && <p className="error" role="alert">Виправте позначені поля{form.concealed && (errors.rateA || errors.rateB) ? ' (частину приховано)' : ''}.</p>}
      </div>
    </form>
  )
}

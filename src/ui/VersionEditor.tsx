import { MAX_FIELDS, type Version } from '../domain/setup'

interface Props { name: 'A' | 'B'; version: Version; onChange(version: Version): void }

const FORM_FIELDS = ["Ім'я", 'Телефон', 'Пошта', 'Місто', 'Компанія', 'Коментар']

/** Чорний або білий напис: який із них контрастніший на вибраному тлі. */
function textOn(color: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(color.slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff'
}

export function VersionEditor({ name, version, onChange }: Props) {
  const set = (patch: Partial<Version>) => onChange({ ...version, ...patch })
  const id = (field: string) => `${name}-${field}`
  return (
    <section className={`version ${name}`} aria-label={`Версія ${name}`}>
      <h2>Версія {name}</h2>
      <div className="landing" aria-label={`Перегляд версії ${name}`} role="group">
        <p className="landing-title">{version.title || 'Заголовок'}</p>
        <p>{version.subtitle}</p>
        {FORM_FIELDS.slice(0, version.fields).map((field) => <div key={field} className="fake-input">{field}</div>)}
        <div className="fake-button" style={{ background: version.buttonColor, color: textOn(version.buttonColor) }}>{version.buttonText || 'Кнопка'}</div>
      </div>
      <div className="field"><label htmlFor={id('title')}>Заголовок</label>
        <input id={id('title')} value={version.title} onChange={(e) => set({ title: e.target.value })} /></div>
      <div className="field"><label htmlFor={id('subtitle')}>Підзаголовок</label>
        <input id={id('subtitle')} value={version.subtitle} onChange={(e) => set({ subtitle: e.target.value })} /></div>
      <div className="field"><label htmlFor={id('button')}>Текст кнопки</label>
        <input id={id('button')} value={version.buttonText} onChange={(e) => set({ buttonText: e.target.value })} /></div>
      <div className="pair">
        <div className="field"><label htmlFor={id('color')}>Колір кнопки</label>
          <input id={id('color')} type="color" value={version.buttonColor} onChange={(e) => set({ buttonColor: e.target.value })} /></div>
        <div className="field"><label htmlFor={id('fields')}>Полів у формі: {version.fields}</label>
          <input id={id('fields')} type="range" min={0} max={MAX_FIELDS} value={version.fields} onChange={(e) => set({ fields: Number(e.target.value) })} /></div>
      </div>
    </section>
  )
}

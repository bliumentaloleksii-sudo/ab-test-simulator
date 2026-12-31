interface Props {
  id: string
  label: string
  value: string
  suffix?: string
  hint?: string
  error?: string | undefined
  onChange(value: string): void
}

export function NumberField({ id, label, value, suffix, hint, error, onChange }: Props) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="with-suffix">
        <input id={id} inputMode="decimal" value={value} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined}
          onChange={(e) => onChange(e.target.value)} />
        {suffix && <span>{suffix}</span>}
      </div>
      {(error || hint) && <p id={`${id}-note`} className={error ? 'error' : 'hint'}>{error ?? hint}</p>}
    </div>
  )
}

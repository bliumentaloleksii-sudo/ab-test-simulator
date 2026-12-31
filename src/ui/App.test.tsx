// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App, SETUP_KEY } from './App'

const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }))
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const start = () => fireEvent.click(screen.getByRole('button', { name: 'Запустити тест' }))
const conclusion = () => screen.getByRole('region', { name: 'Висновок' }).textContent

describe('симулятор', () => {
  it('перегляд змінюється разом із редактором, введене переживає перезавантаження', () => {
    const first = render(<App />)
    fireEvent.change(document.getElementById('A-title')!, { target: { value: 'Новий заголовок' } })
    expect(screen.getByRole('group', { name: 'Перегляд версії A' }).textContent).toContain('Новий заголовок')
    first.unmount()
    render(<App />)
    expect(screen.getByRole('group', { name: 'Перегляд версії A' }).textContent).toContain('Новий заголовок')
  })

  it('план рахується до запуску: 2213 для 5% і 2 в. п.', () => {
    render(<App />)
    tab('Трафік')
    expect(document.querySelector('.planned strong')!.textContent!.replace(/\s/g, '')).toBe('2213')
  })

  it('той самий seed повторює екран результату', () => {
    render(<App />)
    tab('Трафік'); start()
    const first = document.querySelector('.result')!.textContent
    tab('Трафік'); start()
    expect(document.querySelector('.result')!.textContent).toBe(first)
  })

  it('за малого трафіку радить не зупиняти тест', () => {
    render(<App />)
    tab('Трафік'); fill('Відвідувачів разом', '1000'); start()
    expect(conclusion()).toContain('Замало даних, не зупиняй тест')
  })

  it('велика різниця значуща, краща версія названа', () => {
    render(<App />)
    tab('Трафік'); fill('Версія B', '12'); start()
    expect(conclusion()).toContain('Різниця значуща: краща версія B')
  })

  it('ділення на нуль показує «—» і не ламає екран', () => {
    render(<App />)
    tab('Трафік'); fill('Версія A', '0'); fill('Версія B', '0'); start()
    expect(conclusion()).toContain('Не можна сказати')
    expect([...document.querySelectorAll('dd')].slice(0, 3).map((dd) => dd.textContent)).toEqual(['—', '—', '—'])
    expect(document.body.textContent).not.toContain('NaN')
  })

  it('приховані конверсії видно лише після «Показати»', () => {
    render(<App />)
    tab('Трафік'); fireEvent.click(screen.getByLabelText('Випадкові та приховані')); start()
    const row = () => screen.getByText('Справжня конверсія').closest('tr')!.textContent
    expect(row()).not.toContain('%')
    fireEvent.click(screen.getByRole('button', { name: 'Показати' }))
    expect(row()).toContain('%')
  })

  it('з помилкою не запускається й веде до поля', () => {
    render(<App />)
    tab('Трафік'); fill('Мінімальний ефект', '0'); start()
    expect(screen.getByRole('alert').textContent).toContain('Виправте')
    expect(document.activeElement).toBe(screen.getByLabelText('Мінімальний ефект'))
  })

  it('пошкоджені налаштування не затираються мовчки', () => {
    localStorage.setItem(SETUP_KEY, '[{"a":1}]')
    render(<App />)
    expect(screen.getByRole('alert').textContent).toContain('пошкоджено')
  })
})

describe('підглядання', () => {
  it('серія A/A-тестів показує, що підглядання помиляється частіше', () => {
    render(<App />)
    tab('Підглядання')
    fireEvent.click(screen.getByRole('button', { name: /^Запустити 1.000 тестів$/ }))
    const [once, ever] = [...document.querySelectorAll('.bars strong')].map((el) => parseFloat(el.textContent!.replace(',', '.')))
    expect(once).toBeLessThan(8)
    expect(ever).toBeGreaterThan(once! * 2)
  })
  it('неправильне число пояснює помилку замість графіка', () => {
    render(<App />)
    tab('Підглядання'); fill('Відвідувачів разом', '150')
    expect(screen.getByText(/Кратне 100/)).toBeTruthy()
    expect(document.querySelector('svg')).toBeNull()
  })
})

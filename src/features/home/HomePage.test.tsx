import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { HomePage } from './HomePage'

describe('главная страница', () => {
  it('показывает заголовок, предметы и основные возможности', async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Подготовка к ЕГЭ')
    expect(screen.getByRole('heading', { name: 'Математика' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Физика' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Информатика' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Банк задач' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Конструктор вариантов' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Тренажёр экзамена' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Доски для решений' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Конструктор сечений' })).toBeInTheDocument()
  })

  it('ведёт на страницы предметов и инструментов', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'))
    expect(links).toContain('/math')
    expect(links).toContain('/physics')
    expect(links).toContain('/informatics')
    expect(links).toContain('/math/builder')
    expect(links).toContain('/math/tasks')
  })
})

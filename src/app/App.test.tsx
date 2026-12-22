import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'

beforeEach(() => {
  window.location.hash = '#/'
  window.localStorage.clear()
  document.documentElement.dataset.theme = 'light'
})

describe('оболочка приложения', () => {
  it('открывает главную по умолчанию', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Подготовка к ЕГЭ')
  })

  it('открывает предмет по маршруту', async () => {
    window.location.hash = '#/physics'
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Физика' })).toBeInTheDocument()
  })

  it('показывает 404 для неизвестного предмета', async () => {
    window.location.hash = '#/russian'
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Такой страницы нет' })).toBeInTheDocument()
  })

  it('циклически переключает тему и применяет её к документу', async () => {
    const user = userEvent.setup()
    render(<App />)
    const toggle = await screen.findByRole('button', { name: /Светлая тема/ })
    await user.click(toggle)
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))
    expect(screen.getByRole('button', { name: /Тёмная тема/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Тёмная тема/ }))
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('blue'))
  })
})

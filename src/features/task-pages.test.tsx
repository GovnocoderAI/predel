import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useProgress } from '../stores/progress'
import { clearContentCache } from '../lib/content'
import { renderSubject } from '../test/renderSubject'

beforeEach(() => {
  clearContentCache()
  useProgress.setState({ tasks: {}, cart: { math: [], physics: [], informatics: [] } })
})

describe('дашборд предмета', () => {
  it('показывает структуру и реальные задачи из пакета', async () => {
    renderSubject('/math')
    expect(await screen.findByRole('heading', { level: 1, name: 'Математика' })).toBeInTheDocument()
    expect(await screen.findByText('0 из 3 задач', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('Задания по номерам')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Планиметрия/ })).toHaveAttribute('href', '/math/tasks?number=1')
    expect(screen.getAllByText('Задачи появятся в следующем обновлении').length).toBeGreaterThan(0)
  })

  it('показывает прогресс после решения задачи', async () => {
    useProgress.setState({
      tasks: {
        'math-01-01': { attempts: 1, solved: true, lastStatus: 'correct', lastAt: 1, history: [] },
      },
      cart: { math: ['math-01-01'], physics: [], informatics: [] },
    })
    renderSubject('/math')
    expect(await screen.findByText('1 из 3 задач', { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /В варианте: 1/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Продолжить подготовку/ })).toBeInTheDocument()
  })
})

describe('банк задач', () => {
  it('показывает список, ищет и фильтрует', async () => {
    const user = userEvent.setup()
    renderSubject('/math/tasks')
    expect(await screen.findByRole('heading', { level: 1, name: 'Банк задач' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Вписанная окружность и периметр четырёхугольника' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Логарифмическое уравнение с отбором корней' })).toBeInTheDocument()
    expect(screen.getByText(/Найдено/)).toHaveTextContent('3 из 3')

    await user.click(screen.getByRole('button', { name: 'Базовый' }))
    await waitFor(() => expect(screen.getByText(/Найдено/)).toHaveTextContent('2 из 3'))
    expect(screen.queryByRole('heading', { name: 'Логарифмическое уравнение с отбором корней' })).not.toBeInTheDocument()

    const search = screen.getByLabelText('Поиск по задачам')
    await user.type(search, 'иррациональное')
    await waitFor(() => expect(screen.getByText(/Найдено/)).toHaveTextContent('1 из 3'))
    expect(screen.getByRole('heading', { name: 'Иррациональное уравнение' })).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: /Сбросить фильтры/ })[0]!)
    await waitFor(() => expect(screen.getByText(/Найдено/)).toHaveTextContent('3 из 3'))
  })

  it('показывает пустое состояние и сбрасывает его', async () => {
    const user = userEvent.setup()
    renderSubject('/math/tasks')
    const search = await screen.findByLabelText('Поиск по задачам')
    await user.type(search, 'нет такой задачи')
    expect(await screen.findByRole('heading', { name: 'Ничего не нашлось' })).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: /Сбросить фильтры/ })[0]!)
    expect(await screen.findByRole('heading', { name: 'Вписанная окружность и периметр четырёхугольника' })).toBeInTheDocument()
  })

  it('добавляет и убирает задачу из варианта', async () => {
    const user = userEvent.setup()
    renderSubject('/math/tasks')
    expect(await screen.findByRole('link', { name: /В варианте: 0/ })).toBeInTheDocument()
    const addButtons = screen.getAllByRole('button', { name: 'В вариант' })
    await user.click(addButtons[0]!)
    expect(useProgress.getState().cart.math).toEqual(['math-01-01'])
    expect(await screen.findByRole('link', { name: /В варианте: 1/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'В варианте' }))
    expect(useProgress.getState().cart.math).toEqual([])
  })
})

describe('страница задачи', () => {
  it('проверяет числовой ответ, показывает решение и сохраняет прогресс', async () => {
    const user = userEvent.setup()
    renderSubject('/math/task/math-01-01')
    expect(await screen.findByRole('heading', { level: 1, name: 'Вписанная окружность и периметр четырёхугольника' })).toBeInTheDocument()
    const input = screen.getByLabelText('Ответ')
    await user.type(input, '4')
    await user.click(screen.getByRole('button', { name: 'Проверить ответ' }))
    expect(await screen.findByText('Неверно', { selector: 'strong' })).toBeInTheDocument()
    expect(useProgress.getState().tasks['math-01-01']).toMatchObject({ attempts: 1, solved: false, lastStatus: 'incorrect' })

    await user.click(screen.getByRole('button', { name: 'Показать решение' }))
    expect(await screen.findByRole('heading', { name: 'Свойство описанного четырёхугольника' })).toBeInTheDocument()
    expect(screen.getByText('Ответ', { selector: '.solution-answer span' }).closest('.solution-answer')).toHaveTextContent('3')

    await user.clear(input)
    await user.type(input, '3')
    await user.click(screen.getByRole('button', { name: 'Проверить ответ' }))
    expect(await screen.findByText('Верно', { selector: 'strong' })).toBeInTheDocument()
    expect(useProgress.getState().tasks['math-01-01']).toMatchObject({ attempts: 2, solved: true, lastStatus: 'correct' })
    expect(await screen.findByText('Задача уже засчитана')).toBeInTheDocument()
  })

  it('принимает десятичную запятую и пробелы', async () => {
    const user = userEvent.setup()
    renderSubject('/physics/task/phys-01-01')
    const input = await screen.findByLabelText('Ответ')
    await user.type(input, ' 200 ')
    await user.click(screen.getByRole('button', { name: 'Проверить ответ' }))
    expect(await screen.findByText('Верно', { selector: 'strong' })).toBeInTheDocument()
  })

  it('проверяет развёрнутый ответ по критериям', async () => {
    const user = userEvent.setup()
    renderSubject('/math/task/math-13-01')
    expect(await screen.findByRole('heading', { level: 1, name: 'Логарифмическое уравнение с отбором корней' })).toBeInTheDocument()
    expect(screen.getByText(/Максимальный балл за задание — 2/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Показать решение и критерии' }))
    expect(await screen.findByRole('heading', { name: 'Критерии оценивания' })).toBeInTheDocument()
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes).toHaveLength(2)
    const criteriaLabels = checkboxes.map((checkbox) => checkbox.closest('label')!)
    await user.click(criteriaLabels[0]!)
    expect(screen.getByText('1', { selector: '.criteria__score strong' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Сохранить результат' }))
    expect(await screen.findByText('Записано: 1 из 2.', { exact: false })).toBeInTheDocument()
    expect(useProgress.getState().tasks['math-13-01']).toMatchObject({ solved: false, selfScore: 1, maxScore: 2 })

    await user.click(criteriaLabels[1]!)
    expect(screen.getByText('2', { selector: '.criteria__score strong' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Сохранить результат' }))
    expect(await screen.findByText(/Задача засчитана/)).toBeInTheDocument()
    expect(useProgress.getState().tasks['math-13-01']).toMatchObject({ solved: true, selfScore: 2, maxScore: 2 })
  })

  it('проверяет последовательность чисел', async () => {
    const user = userEvent.setup()
    renderSubject('/informatics/task/inf-26-01')
    const input = await screen.findByLabelText('Ответ')
    await user.type(input, '9, 12, 18, 30')
    await user.click(screen.getByRole('button', { name: 'Проверить ответ' }))
    expect(await screen.findByText('Верно', { selector: 'strong' })).toBeInTheDocument()
  })

  it('показывает сообщение для несуществующей задачи', async () => {
    renderSubject('/math/task/math-99-99')
    expect(await screen.findByRole('heading', { name: 'Задача не найдена' })).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /К банку задач/ })
    expect(link).toHaveAttribute('href', '/math/tasks')
  })

  it('переходит к следующей задаче и сбрасывает состояние', async () => {
    const user = userEvent.setup()
    renderSubject('/math/task/math-01-01')
    const input = await screen.findByLabelText('Ответ')
    await user.type(input, '4')
    await user.click(screen.getByRole('button', { name: 'Проверить ответ' }))
    expect(await screen.findByText('Неверно', { selector: 'strong' })).toBeInTheDocument()
    const next = screen.getByRole('link', { name: /Следующая/ })
    await user.click(next)
    expect(await screen.findByRole('heading', { level: 1, name: 'Иррациональное уравнение' })).toBeInTheDocument()
    expect(screen.getByLabelText('Ответ')).toHaveValue('')
    expect(screen.queryByText('Неверно', { selector: 'strong' })).not.toBeInTheDocument()
  })
})

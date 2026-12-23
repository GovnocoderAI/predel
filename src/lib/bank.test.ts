import { describe, expect, it } from 'vitest'
import type { Task } from '../content/schema'
import type { TaskProgress } from '../stores/progress'
import {
  DEFAULT_FILTERS,
  collectTags,
  difficultyLabel,
  filterTasks,
  hasActiveFilters,
  parseFilters,
  plainSnippet,
  serializeFilters,
  type BankFilters,
} from './bank'

function makeTask(index: number): Task {
  const number = (index % 19) + 1
  return {
    id: `math-${String(number).padStart(2, '0')}-${String(index).padStart(3, '0')}`,
    subject: 'math',
    number,
    topic: `Тема ${number}`,
    title: `Задача ${index}`,
    statement: index % 2 === 0 ? 'Найдите площадь треугольника' : 'Решите уравнение с логарифмом',
    answer: { kind: 'numeric', value: index },
    solution: [{ title: 'Шаг', content: 'Решение' }],
    difficulty: ((index % 3) + 1) as 1 | 2 | 3,
    source: { label: 'Тест' },
    year: 2027,
    tags: index % 2 === 0 ? ['геометрия'] : ['логарифмы', 'уравнения'],
    methodIds: [],
  }
}

describe('фильтрация банка задач', () => {
  const tasks = Array.from({ length: 5000 }, (_, index) => makeTask(index))

  it('фильтрует по номеру, сложности и тегу', () => {
    const filters: BankFilters = { ...DEFAULT_FILTERS, number: 3, difficulty: 2, tag: 'логарифмы' }
    const result = filterTasks(tasks, filters)
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((task) => task.number === 3 && task.difficulty === 2 && task.tags.includes('логарифмы'))).toBe(true)
  })

  it('ищет по нескольким словам без учёта регистра', () => {
    const result = filterTasks(tasks, { ...DEFAULT_FILTERS, query: '  ПЛОЩАДЬ   треугольника ' })
    expect(result.length).toBe(2500)
    expect(result.every((task) => task.statement.includes('площадь'))).toBe(true)
    expect(filterTasks(tasks, { ...DEFAULT_FILTERS, query: 'площадь логарифм' })).toEqual([])
  })

  it('учитывает статус решения и ошибок', () => {
    const progress: Record<string, TaskProgress> = {
      'math-01-000': { attempts: 1, solved: true, lastStatus: 'correct', lastAt: 1, history: [] },
      'math-02-001': { attempts: 1, solved: false, lastStatus: 'incorrect', lastAt: 1, history: [] },
    }
    expect(filterTasks(tasks, { ...DEFAULT_FILTERS, status: 'solved' }, progress).map((task) => task.id)).toEqual(['math-01-000'])
    expect(filterTasks(tasks, { ...DEFAULT_FILTERS, status: 'errors' }, progress).map((task) => task.id)).toEqual(['math-02-001'])
    expect(filterTasks(tasks, { ...DEFAULT_FILTERS, status: 'unsolved' }, progress)).toHaveLength(4999)
  })

  it('сортирует по номеру, сложности и названию', () => {
    const sample = tasks.slice(0, 30)
    const byNumber = filterTasks(sample, { ...DEFAULT_FILTERS, sort: 'number' })
    for (let index = 1; index < byNumber.length; index += 1) {
      expect(byNumber[index - 1]!.number).toBeLessThanOrEqual(byNumber[index]!.number)
    }
    const asc = filterTasks(sample, { ...DEFAULT_FILTERS, sort: 'difficulty-asc' })
    for (let index = 1; index < asc.length; index += 1) {
      expect(asc[index - 1]!.difficulty).toBeLessThanOrEqual(asc[index]!.difficulty)
    }
    const desc = filterTasks(sample, { ...DEFAULT_FILTERS, sort: 'difficulty-desc' })
    expect(desc[0]!.difficulty).toBe(3)
    const byTitle = filterTasks(sample, { ...DEFAULT_FILTERS, sort: 'title' })
    expect(byTitle.map((task) => task.title)).toEqual([...byTitle.map((task) => task.title)].sort((a, b) => a.localeCompare(b, 'ru')))
  })

  it('выдерживает 5000 задач и 30 прогонов быстрее разумного предела', () => {
    const started = performance.now()
    for (let index = 0; index < 30; index += 1) {
      filterTasks(tasks, { ...DEFAULT_FILTERS, query: 'треугольник', difficulty: ((index % 3) + 1) as 1 | 2 | 3 })
    }
    const elapsed = performance.now() - started
    expect(elapsed).toBeLessThan(3000)
  })

  it('собирает теги и подписывает сложность', () => {
    expect(collectTags(tasks.slice(0, 10))).toEqual(['геометрия', 'логарифмы', 'уравнения'])
    expect(difficultyLabel(1)).toBe('Базовый')
    expect(difficultyLabel(2)).toBe('Повышенный')
    expect(difficultyLabel(3)).toBe('Высокий')
  })
})

describe('параметры фильтров в адресе', () => {
  it('сериализует и разбирает параметры', () => {
    const filters: BankFilters = {
      query: 'сечение',
      number: 14,
      difficulty: 3,
      status: 'errors',
      tag: 'стереометрия',
      sort: 'difficulty-desc',
    }
    expect(hasActiveFilters(filters)).toBe(true)
    expect(parseFilters(serializeFilters(filters))).toEqual(filters)
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false)
  })

  it('игнорирует мусорные значения', () => {
    const parsed = parseFilters(new URLSearchParams('number=-2&difficulty=9&status=bad&sort=weird'))
    expect(parsed).toEqual({ ...DEFAULT_FILTERS, number: null, difficulty: null, status: 'all', sort: 'number' })
    expect(parseFilters(new URLSearchParams('number=5.5')).number).toBeNull()
  })
})

describe('краткое описание условия', () => {
  it('убирает разметку и обрезает длинный текст', () => {
    const snippet = plainSnippet('Найдите корень уравнения $\\sqrt{3x+7}=4$.', 20)
    expect(snippet).not.toContain('$')
    expect(snippet).not.toContain('\\sqrt')
    expect(snippet.length).toBeLessThanOrEqual(21)
    expect(plainSnippet('Короткий текст')).toBe('Короткий текст')
  })
})

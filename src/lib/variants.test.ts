import { describe, expect, it } from 'vitest'
import type { Task } from '../content/schema'
import {
  computeAttemptResult,
  decodeShareToken,
  encodeShareToken,
  formatClock,
  generateTaskIds,
  mistakeTaskIds,
  type Attempt,
} from './variants'

function task(id: string, number: number, subject: Task['subject'] = 'math', answer: Task['answer'] = { kind: 'numeric', value: number }): Task {
  return {
    id,
    subject,
    number,
    topic: `Тема ${number}`,
    title: `Задача ${id}`,
    statement: 'Условие задачи достаточно длинное для схемы',
    answer,
    solution: [{ title: 'Шаг', content: 'Решение' }],
    difficulty: 1,
    source: { label: 'Тест' },
    year: 2027,
    tags: [],
    methodIds: [],
  }
}

describe('генерация варианта', () => {
  const tasks = Array.from({ length: 38 }, (_, index) => task(`math-${String((index % 19) + 1).padStart(2, '0')}-${index}`, (index % 19) + 1))

  it('полный вариант содержит все номера по одному разу', () => {
    const ids = generateTaskIds('math', tasks, { mode: 'full', seed: 42 })
    expect(ids).toHaveLength(19)
    expect(new Set(ids).size).toBe(19)
    expect(ids.every((id) => id.startsWith('math-'))).toBe(true)
  })

  it('одинаковый seed даёт одинаковый вариант, разные seed могут различаться', () => {
    const first = generateTaskIds('math', tasks, { mode: 'full', seed: 7 })
    const second = generateTaskIds('math', tasks, { mode: 'full', seed: 7 })
    const third = generateTaskIds('math', tasks, { mode: 'full', seed: 8 })
    expect(first).toEqual(second)
    expect(third).not.toEqual(first)
  })

  it('пользовательский набор берёт только выбранные номера', () => {
    const ids = generateTaskIds('math', tasks, { mode: 'custom', numbers: [1, 5, 19, 99, 1], seed: 1 })
    expect(ids).toHaveLength(3)
    expect(ids.map((id) => Number(id.split('-')[1]))).toEqual([1, 5, 19])
  })

  it('режим корзины сохраняет порядок и убирает неизвестные и повторы', () => {
    const ids = generateTaskIds('math', tasks, {
      mode: 'cart',
      taskIds: ['math-05-4', 'unknown', 'math-05-4', 'math-02-1'],
    })
    expect(ids).toEqual(['math-05-4', 'math-02-1'])
  })

  it('5000 прогонов не создают дублей и сохраняют размер', () => {
    for (let seed = 1; seed <= 5000; seed += 1) {
      const ids = generateTaskIds('math', tasks, { mode: 'full', seed })
      expect(ids).toHaveLength(19)
      expect(new Set(ids).size).toBe(19)
    }
  })
})

describe('ссылка на вариант', () => {
  it('кодирует и декодирует вариант с русским названием', () => {
    const token = encodeShareToken({ subject: 'physics', taskIds: ['phys-01-01', 'phys-02-01'], name: 'Вариант по механике' })
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(decodeShareToken(token)).toEqual({
      subject: 'physics',
      taskIds: ['phys-01-01', 'phys-02-01'],
      name: 'Вариант по механике',
    })
  })

  it('отклоняет мусор, пустые и огромные ссылки', () => {
    for (const token of ['', 'abc', '!!!', 'a'.repeat(4001), encodeShareToken({ subject: 'math', taskIds: [] })]) {
      expect(decodeShareToken(token), token.slice(0, 20)).toBeNull()
    }
    expect(decodeShareToken(null)).toBeNull()
    const wrong = btoa(JSON.stringify({ v: 2, s: 'math', t: ['math-01-01'] })).replace(/=+$/, '')
    expect(decodeShareToken(wrong)).toBeNull()
  })

  it('убирает повторы идентификаторов', () => {
    const token = encodeShareToken({ subject: 'math', taskIds: ['math-01-01', 'math-01-01', 'math-02-01'] })
    expect(decodeShareToken(token)?.taskIds).toEqual(['math-01-01', 'math-02-01'])
  })
})

describe('результат попытки', () => {
  const tasks = [
    task('math-01-01', 1, 'math', { kind: 'numeric', value: 3 }),
    task('math-02-01', 2, 'math', { kind: 'sequence', accepted: ['12 34'] }),
    task('math-03-01', 3, 'math', { kind: 'numeric', value: 9 }),
    task('math-13-01', 13, 'math', {
      kind: 'detailed',
      maxScore: 2,
      criteria: [
        { id: 'a', label: 'Первое', points: 1 },
        { id: 'b', label: 'Второе', points: 1 },
      ],
      reference: '4',
    }),
  ]

  function attempt(answers: Attempt['answers']): Attempt {
    return {
      id: 'a1',
      subject: 'math',
      name: 'Тест',
      taskIds: tasks.map((item) => item.id),
      startedAt: 1000,
      durationMinutes: 60,
      status: 'finished',
      answers,
      current: 0,
    }
  }

  it('считает верные, неверные, пустые и развёрнутые ответы', () => {
    const result = computeAttemptResult(
      attempt({
        'math-01-01': { raw: '3' },
        'math-02-01': { raw: '12, 34' },
        'math-13-01': { notes: 'решение', selfScore: 1 },
      }),
      tasks,
    )
    expect(result.primaryScore).toBe(1 + 1 + 1)
    expect(result.maxPrimary).toBe(1 + 1 + 1 + 2)
    expect(result.correctCount).toBe(2)
    expect(result.unansweredCount).toBe(1)
    expect(result.selfCount).toBe(1)
    expect(result.items.find((item) => item.task.id === 'math-13-01')).toMatchObject({ status: 'self', score: 1, answered: true })
    expect(result.items.find((item) => item.task.id === 'math-03-01')).toMatchObject({ status: 'unanswered', answered: false })
  })

  it('помечает неверный ответ и ожидающий проверки развёрнутый', () => {
    const result = computeAttemptResult(attempt({ 'math-01-01': { raw: '4' }, 'math-13-01': { notes: 'ход' } }), tasks)
    expect(result.items.find((item) => item.task.id === 'math-01-01')).toMatchObject({ status: 'incorrect', score: 0, answered: true })
    expect(result.items.find((item) => item.task.id === 'math-13-01')).toMatchObject({ status: 'pending', score: 0 })
    expect(result.pendingCount).toBe(1)
    expect(mistakeTaskIds(result)).toEqual(['math-01-01', 'math-02-01', 'math-03-01'])
  })

  it('группирует результат по номерам и ограничивает баллы', () => {
    const result = computeAttemptResult(attempt({ 'math-13-01': { selfScore: 99 } }), tasks)
    expect(result.items.find((item) => item.task.id === 'math-13-01')?.score).toBe(2)
    expect(result.byNumber.map((item) => item.number)).toEqual([1, 2, 3, 13])
    expect(result.byNumber.find((item) => item.number === 13)?.score).toBe(2)
  })
})

describe('таймер', () => {
  it('форматирует время', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(-100)).toBe('00:00')
    expect(formatClock(65_000)).toBe('01:05')
    expect(formatClock(235 * 60_000)).toBe('3:55:00')
    expect(formatClock(3_600_000 + 61_000)).toBe('1:01:01')
  })
})

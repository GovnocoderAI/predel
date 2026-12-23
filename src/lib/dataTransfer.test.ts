import { beforeEach, describe, expect, it } from 'vitest'
import { applyImportedData, exportAppData, parseImportedData } from './dataTransfer'
import { useProgress } from '../stores/progress'
import { useVariants } from '../stores/variants'
import { useSettings } from '../stores/settings'

beforeEach(() => {
  useProgress.setState({ tasks: {}, cart: { math: [], physics: [], informatics: [] } })
  useVariants.setState({ variants: [], attempts: [], activeAttemptId: null })
  useSettings.setState({ theme: 'light', lastSubject: 'math' })
})

describe('экспорт и импорт данных', () => {
  it('экспортирует и восстанавливает прогресс, варианты и настройки', () => {
    useProgress.getState().recordAttempt('math-01-01', { status: 'correct', answer: '3' })
    useProgress.getState().recordSelfScore('math-13-01', 2, 2)
    useProgress.getState().toggleCart('math', 'math-01-01')
    const variantId = useVariants.getState().saveVariant({ subject: 'math', name: 'Мой вариант', taskIds: ['math-01-01'], durationMinutes: 60, mode: 'custom' })
    const attemptId = useVariants.getState().startAttempt({ subject: 'math', name: 'Попытка', taskIds: ['math-01-01'], durationMinutes: 60, variantId })
    useSettings.setState({ theme: 'blue', lastSubject: 'physics' })

    const exported = exportAppData()
    const json = JSON.parse(JSON.stringify(exported)) as unknown
    useProgress.setState({ tasks: {}, cart: { math: [], physics: [], informatics: [] } })
    useVariants.setState({ variants: [], attempts: [], activeAttemptId: null })
    useSettings.setState({ theme: 'light', lastSubject: 'math' })

    const parsed = parseImportedData(json)
    expect(parsed).not.toBeNull()
    applyImportedData(parsed!)
    expect(useProgress.getState().tasks['math-01-01']?.solved).toBe(true)
    expect(useProgress.getState().tasks['math-13-01']?.selfScore).toBe(2)
    expect(useProgress.getState().cart.math).toEqual(['math-01-01'])
    expect(useVariants.getState().variants[0]?.name).toBe('Мой вариант')
    expect(useVariants.getState().attempts[0]?.id).toBe(attemptId)
    expect(useVariants.getState().activeAttemptId).toBe(attemptId)
    expect(useSettings.getState()).toMatchObject({ theme: 'blue', lastSubject: 'physics' })
  })

  it('отклоняет чужой формат и мусор', () => {
    expect(parseImportedData(null)).toBeNull()
    expect(parseImportedData({ app: 'other', version: 1 })).toBeNull()
    expect(parseImportedData({ app: 'predel', version: 2 })).toBeNull()
    expect(parseImportedData('text')).toBeNull()
  })

  it('очищает повреждённые записи, оставляя корректные', () => {
    const parsed = parseImportedData({
      app: 'predel',
      version: 1,
      settings: { theme: 'neon', lastSubject: 'russian' },
      progress: {
        tasks: {
          good: { attempts: 2, solved: true, lastStatus: 'correct', lastAt: 10, history: [] },
          bad: { attempts: 'много' },
        },
        cart: { math: ['math-01-01', 5, null], physics: 'нет' },
      },
      variants: {
        variants: [
          { id: 'v1', subject: 'math', name: 'Ок', taskIds: ['math-01-01'], createdAt: 1, durationMinutes: 60, mode: 'custom' },
          { id: 'v2', subject: 'russian', name: 'Плохо', taskIds: [] },
        ],
        attempts: [
          { id: 'a1', subject: 'math', name: 'Ок', taskIds: ['math-01-01'], startedAt: 1, durationMinutes: 60, status: 'finished', answers: {}, current: 0 },
          { id: 'a2', subject: 'math', name: 'Плохо', taskIds: [], status: 'unknown' },
        ],
        activeAttemptId: 'missing',
      },
    })
    expect(parsed?.settings).toEqual({ theme: 'light', lastSubject: 'math' })
    expect(Object.keys(parsed?.progress.tasks ?? {})).toEqual(['good'])
    expect(parsed?.progress.cart.math).toEqual(['math-01-01'])
    expect(parsed?.progress.cart.physics).toEqual([])
    expect(parsed?.variants.variants.map((item) => item.id)).toEqual(['v1'])
    expect(parsed?.variants.attempts.map((item) => item.id)).toEqual(['a1'])
    expect(parsed?.variants.activeAttemptId).toBeNull()
  })
})

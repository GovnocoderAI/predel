import { describe, expect, it, beforeEach } from 'vitest'
import { useProgress } from './progress'

beforeEach(() => {
  useProgress.setState({ tasks: {}, cart: { math: [], physics: [], informatics: [] } })
})

describe('прогресс решения задач', () => {
  it('засчитывает правильный ответ и сохраняет попытки', () => {
    const state = useProgress.getState()
    state.recordAttempt('math-01-01', { status: 'incorrect', answer: '4' })
    expect(useProgress.getState().tasks['math-01-01']).toMatchObject({
      attempts: 1,
      solved: false,
      lastStatus: 'incorrect',
      lastAnswer: '4',
    })
    useProgress.getState().recordAttempt('math-01-01', { status: 'correct', answer: '3' })
    expect(useProgress.getState().tasks['math-01-01']).toMatchObject({
      attempts: 2,
      solved: true,
      lastStatus: 'correct',
      lastAnswer: '3',
    })
    expect(useProgress.getState().tasks['math-01-01']?.history).toHaveLength(2)
  })

  it('не снимает отметку «решено» после следующей ошибки', () => {
    useProgress.getState().recordAttempt('t', { status: 'correct', answer: '1' })
    useProgress.getState().recordAttempt('t', { status: 'incorrect', answer: '2' })
    const progress = useProgress.getState().tasks.t
    expect(progress?.solved).toBe(true)
    expect(progress?.lastStatus).toBe('incorrect')
    expect(progress?.attempts).toBe(2)
  })

  it('оценивает развёрнутый ответ по критериям', () => {
    useProgress.getState().recordSelfScore('math-13-01', 1, 2)
    expect(useProgress.getState().tasks['math-13-01']).toMatchObject({
      solved: false,
      lastStatus: 'self',
      selfScore: 1,
      maxScore: 2,
      lastAnswer: '1/2',
    })
    useProgress.getState().recordSelfScore('math-13-01', 2, 2)
    expect(useProgress.getState().tasks['math-13-01']).toMatchObject({ solved: true, selfScore: 2 })
    expect(useProgress.getState().tasks['math-13-01']?.attempts).toBe(2)
  })

  it('ограничивает оценку и историю', () => {
    useProgress.getState().recordSelfScore('t', 99, 2)
    expect(useProgress.getState().tasks.t?.selfScore).toBe(2)
    useProgress.getState().recordSelfScore('t', -5, 2)
    expect(useProgress.getState().tasks.t?.selfScore).toBe(0)
    for (let index = 0; index < 50; index += 1) {
      useProgress.getState().recordAttempt('long', { status: 'incorrect', answer: String(index) })
    }
    expect(useProgress.getState().tasks.long?.history).toHaveLength(30)
    expect(useProgress.getState().tasks.long?.attempts).toBe(50)
  })

  it('добавляет и убирает задачи из варианта без повторов', () => {
    useProgress.getState().toggleCart('math', 'math-01-01')
    useProgress.getState().toggleCart('math', 'math-01-01')
    expect(useProgress.getState().cart.math).toEqual([])
    useProgress.getState().toggleCart('math', 'math-01-01')
    useProgress.getState().toggleCart('math', 'math-06-01')
    expect(useProgress.getState().cart.math).toEqual(['math-01-01', 'math-06-01'])
    expect(useProgress.getState().cart.physics).toEqual([])
    useProgress.getState().clearCart('math')
    expect(useProgress.getState().cart.math).toEqual([])
  })

  it('сбрасывает отдельную задачу и весь прогресс', () => {
    useProgress.getState().recordAttempt('a', { status: 'correct', answer: '1' })
    useProgress.getState().recordAttempt('b', { status: 'correct', answer: '2' })
    useProgress.getState().toggleCart('physics', 'phys-01-01')
    useProgress.getState().resetTask('a')
    expect(useProgress.getState().tasks.a).toBeUndefined()
    expect(useProgress.getState().tasks.b?.solved).toBe(true)
    useProgress.getState().resetProgress()
    expect(useProgress.getState().tasks).toEqual({})
    expect(useProgress.getState().cart.physics).toEqual([])
  })
})

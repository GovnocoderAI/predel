import { describe, expect, it } from 'vitest'
import type { AnswerSpec } from '../content/schema'
import {
  answerInputHint,
  answerPlaceholder,
  checkAnswer,
  formatAnswer,
  isAnswerCorrect,
  normalizeSequence,
  normalizeText,
  parseNumeric,
} from './answers'

const numeric = (value: number, tolerance?: number): AnswerSpec => ({ kind: 'numeric', value, tolerance })
const text = (accepted: string[], extra: Partial<Extract<AnswerSpec, { kind: 'text' }>> = {}): AnswerSpec => ({
  kind: 'text',
  accepted,
  ...extra,
})
const sequence = (accepted: string[], extra: Partial<Extract<AnswerSpec, { kind: 'sequence' }>> = {}): AnswerSpec => ({
  kind: 'sequence',
  accepted,
  ...extra,
})

describe('разбор чисел', () => {
  it('принимает целые, десятичные дроби, запятую, пробелы и минус', () => {
    expect(parseNumeric('12')).toBe(12)
    expect(parseNumeric(' 12,5 ')).toBe(12.5)
    expect(parseNumeric('12.5')).toBe(12.5)
    expect(parseNumeric('1 234,50')).toBe(1234.5)
    expect(parseNumeric('−7')).toBe(-7)
    expect(parseNumeric('+0,25')).toBe(0.25)
    expect(parseNumeric('.5')).toBe(0.5)
    expect(parseNumeric('1e3')).toBe(1000)
  })

  it('отклоняет пустые и нечисловые значения', () => {
    for (const value of ['', '   ', 'abc', '1,2,3', '12a', '--5', '1/2', '0x10', 'NaN', 'Infinity']) {
      expect(parseNumeric(value), value).toBeNull()
    }
  })
})

describe('проверка числового ответа', () => {
  it('сравнивает с допуском', () => {
    expect(checkAnswer(numeric(3), '3').status).toBe('correct')
    expect(checkAnswer(numeric(3), '3,0').status).toBe('correct')
    expect(checkAnswer(numeric(2.5), '2,500').status).toBe('correct')
    expect(checkAnswer(numeric(3), '4').status).toBe('incorrect')
    expect(checkAnswer(numeric(1.4142, 0.001), '1,414').status).toBe('correct')
    expect(checkAnswer(numeric(1.4142, 0.001), '1,416').status).toBe('incorrect')
  })

  it('возвращает empty и понятную ошибку формата', () => {
    expect(checkAnswer(numeric(3), '')).toMatchObject({ status: 'empty' })
    expect(checkAnswer(numeric(3), 'три')).toMatchObject({ status: 'incorrect' })
    expect(checkAnswer(numeric(3), 'три').message).toContain('не число')
  })
})

describe('текстовые ответы', () => {
  it('нормализует регистр, пробелы и ё', () => {
    expect(normalizeText('  Ёжик   в тумане ')).toBe('ежик в тумане')
    expect(normalizeText('A  b', { caseSensitive: true })).toBe('A b')
    expect(normalizeText('A b c', { ignoreSpaces: true })).toBe('abc')
  })

  it('проверяет варианты ответа', () => {
    expect(checkAnswer(text(['Ёж']), 'еж').status).toBe('correct')
    expect(checkAnswer(text(['ABC'], { caseSensitive: true }), 'abc').status).toBe('incorrect')
    expect(checkAnswer(text(['ABC'], { caseSensitive: true }), 'ABC').status).toBe('correct')
    expect(checkAnswer(text(['a b'], { ignoreSpaces: true }), 'ab').status).toBe('correct')
    expect(checkAnswer(text(['да']), 'нет').status).toBe('incorrect')
  })
})

describe('последовательности', () => {
  it('понимает пробелы, запятые, точки с запятой и компактный режим', () => {
    expect(normalizeSequence(' 9, 12;18  30 ')).toBe('9 12 18 30')
    expect(normalizeSequence('1,2,3', { compact: true })).toBe('123')
    expect(checkAnswer(sequence(['9 12 18 30']), '9,12,18,30').status).toBe('correct')
    expect(checkAnswer(sequence(['9 12 18 30']), '30 18 12 9').status).toBe('incorrect')
    expect(checkAnswer(sequence(['123'], { compact: true }), '1 2 3').status).toBe('correct')
  })
})

describe('выбор вариантов', () => {
  const single: AnswerSpec = {
    kind: 'choice',
    options: [
      { value: 'a', label: 'Первый' },
      { value: 'b', label: 'Второй' },
      { value: 'c', label: 'Третий' },
    ],
    correct: ['b'],
  }
  const multi: AnswerSpec = { ...single, correct: ['a', 'c'], multi: true }

  it('проверяет одиночный и множественный выбор', () => {
    expect(checkAnswer(single, ['b']).status).toBe('correct')
    expect(checkAnswer(single, 'b').status).toBe('correct')
    expect(checkAnswer(single, ['a']).status).toBe('incorrect')
    expect(checkAnswer(single, ['a', 'b']).status).toBe('incorrect')
    expect(checkAnswer(multi, ['c', 'a']).status).toBe('correct')
    expect(checkAnswer(multi, ['a']).status).toBe('incorrect')
    expect(checkAnswer(multi, ['a', 'b', 'c']).status).toBe('incorrect')
    expect(checkAnswer(multi, []).status).toBe('empty')
  })
})

describe('развёрнутый ответ', () => {
  const detailed: AnswerSpec = {
    kind: 'detailed',
    maxScore: 2,
    criteria: [
      { id: 'a', label: 'Первое действие', points: 1 },
      { id: 'b', label: 'Верный ответ', points: 1 },
    ],
    reference: '4',
  }

  it('всегда возвращает manual', () => {
    expect(checkAnswer(detailed, '').status).toBe('manual')
    expect(checkAnswer(detailed, '4').status).toBe('manual')
    expect(isAnswerCorrect(detailed, '4')).toBe(false)
    expect(formatAnswer(detailed)).toBeNull()
  })
})

describe('служебные подсказки', () => {
  it('возвращает непустые подсказки и форматирует ответы', () => {
    for (const spec of [
      numeric(2.5),
      text(['да']),
      sequence(['12 34']),
      { kind: 'choice', options: [{ value: 'a', label: 'А' }, { value: 'b', label: 'Б' }], correct: ['b'] } as AnswerSpec,
    ]) {
      expect(answerInputHint(spec).length).toBeGreaterThan(2)
      expect(formatAnswer(spec)?.length).toBeGreaterThan(0)
    }
    expect(answerPlaceholder(numeric(1))).toContain('Например')
    expect(formatAnswer(numeric(2.5))).toBe('2,5')
  })
})

describe('устойчивость к случайному вводу', () => {
  const specs: AnswerSpec[] = [
    numeric(3.14),
    text(['ответ']),
    sequence(['1 2 3']),
    { kind: 'choice', options: [{ value: 'a', label: 'А' }, { value: 'b', label: 'Б' }], correct: ['a'], multi: true },
    { kind: 'detailed', maxScore: 1, criteria: [{ id: 'x', label: 'Критерий', points: 1 }], reference: 'да' },
  ]
  const alphabet = '0123456789.,-+ abcАБВxyz/;:()[]{}!?\n\t'

  it('не бросает исключений на 2000 случайных строках', () => {
    let seed = 42
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
    for (let index = 0; index < 2000; index += 1) {
      const length = Math.floor(random() * 40)
      let input = ''
      for (let char = 0; char < length; char += 1) {
        input += alphabet[Math.floor(random() * alphabet.length)] ?? ''
      }
      for (const spec of specs) {
        const result = checkAnswer(spec, input)
        expect(['correct', 'incorrect', 'empty', 'manual']).toContain(result.status)
        expect(typeof result.message).toBe('string')
      }
    }
  })
})

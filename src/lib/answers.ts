import type { AnswerSpec, ChoiceAnswer, SequenceAnswer, TextAnswer } from '../content/schema'

export type CheckStatus = 'correct' | 'incorrect' | 'empty' | 'manual'

export type CheckResult = {
  status: CheckStatus
  message: string
  normalized?: string
}

const EMPTY: CheckResult = { status: 'empty', message: 'Введите ответ.' }
const CORRECT: CheckResult = { status: 'correct', message: 'Верно. Ответ засчитан.' }
const INCORRECT: CheckResult = { status: 'incorrect', message: 'Неверно. Проверьте вычисления или откройте решение.' }

function asText(raw: string | string[]): string {
  return Array.isArray(raw) ? raw.join(' ') : raw
}

export function parseNumeric(raw: string): number | null {
  const cleaned = raw
    .replace(/[\u00a0\u202f\u2009]/g, ' ')
    .replace(/[−–—]/g, '-')
    .trim()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/^\+/, '')
  if (!cleaned) return null
  if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned)) return null
  const value = Number(cleaned)
  return Number.isFinite(value) ? value : null
}

export function normalizeText(raw: string, options: { caseSensitive?: boolean; ignoreSpaces?: boolean } = {}): string {
  let value = raw.trim().replace(/\s+/g, ' ')
  if (!options.caseSensitive) value = value.toLowerCase().replace(/ё/g, 'е')
  if (options.ignoreSpaces) value = value.replace(/\s+/g, '')
  return value
}

type SequenceOptions = Pick<SequenceAnswer, 'compact' | 'caseSensitive'>

export function normalizeSequence(raw: string, options: SequenceOptions = {}): string {
  const parts = raw
    .replace(/[\u00a0\u202f\u2009]/g, ' ')
    .replace(/[,;|/]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => normalizeText(part, { caseSensitive: options.caseSensitive }))
  if (options.compact) return parts.join('')
  return parts.join(' ')
}

function checkNumeric(answer: Extract<AnswerSpec, { kind: 'numeric' }>, raw: string): CheckResult {
  if (!raw.trim()) return EMPTY
  const value = parseNumeric(raw)
  if (value === null) return { status: 'incorrect', message: 'Это не число. Введите целое число или десятичную дробь.' }
  const tolerance = answer.tolerance ?? 1e-9
  return Math.abs(value - answer.value) <= tolerance ? CORRECT : INCORRECT
}

function checkText(answer: TextAnswer, raw: string): CheckResult {
  if (!raw.trim()) return EMPTY
  const options = { caseSensitive: answer.caseSensitive, ignoreSpaces: answer.ignoreSpaces }
  const user = normalizeText(raw, options)
  return answer.accepted.some((variant) => normalizeText(variant, options) === user) ? CORRECT : INCORRECT
}

function checkSequence(answer: SequenceAnswer, raw: string): CheckResult {
  if (!raw.trim()) return EMPTY
  const options = { compact: answer.compact, caseSensitive: answer.caseSensitive }
  const user = normalizeSequence(raw, options)
  if (!user) return EMPTY
  return answer.accepted.some((variant) => normalizeSequence(variant, options) === user) ? CORRECT : INCORRECT
}

function checkChoice(answer: ChoiceAnswer, raw: string | string[]): CheckResult {
  const selected = (Array.isArray(raw) ? raw : raw.split(','))
    .map((item) => item.trim())
    .filter(Boolean)
  if (selected.length === 0) return EMPTY
  if (!answer.multi && selected.length > 1) return INCORRECT
  const user = new Set(selected)
  const expected = new Set(answer.correct)
  if (user.size !== expected.size) return INCORRECT
  for (const value of expected) {
    if (!user.has(value)) return INCORRECT
  }
  return CORRECT
}

export function checkAnswer(answer: AnswerSpec, raw: string | string[]): CheckResult {
  try {
    if (answer.kind === 'detailed') {
      return { status: 'manual', message: 'Развёрнутое решение сверьте с эталоном и оцените по критериям.' }
    }
    if (answer.kind === 'numeric') return checkNumeric(answer, asText(raw))
    if (answer.kind === 'text') return checkText(answer, asText(raw))
    if (answer.kind === 'sequence') return checkSequence(answer, asText(raw))
    return checkChoice(answer, raw)
  } catch {
    return { status: 'incorrect', message: 'Не удалось проверить ответ. Проверьте формат ввода.' }
  }
}

export function formatAnswer(answer: AnswerSpec): string | null {
  if (answer.kind === 'numeric') {
    return `${String(answer.value).replace('.', ',')}${answer.unit ? ` ${answer.unit}` : ''}`
  }
  if (answer.kind === 'text' || answer.kind === 'sequence') return answer.accepted[0] ?? null
  if (answer.kind === 'choice') {
    const labels = answer.options.filter((option) => answer.correct.includes(option.value)).map((option) => option.label)
    return labels.join(', ')
  }
  return null
}

export function answerInputHint(answer: AnswerSpec): string {
  if (answer.kind === 'numeric') {
    return answer.unit ? `Число${answer.unit ? `, единица: ${answer.unit}` : ''}` : 'Целое число или десятичная дробь'
  }
  if (answer.kind === 'text') return 'Слово или последовательность символов'
  if (answer.kind === 'sequence') return 'Числа через пробел или запятую'
  if (answer.kind === 'choice') return answer.multi ? 'Выберите все верные варианты' : 'Выберите один вариант'
  return 'Развёрнутый ответ'
}

export function answerPlaceholder(answer: AnswerSpec): string {
  if (answer.kind === 'numeric') return 'Например, 12,5'
  if (answer.kind === 'sequence') return 'Например, 12 34'
  if (answer.kind === 'text') return 'Введите ответ'
  return ''
}

export function isAnswerCorrect(answer: AnswerSpec, raw: string | string[]): boolean {
  return checkAnswer(answer, raw).status === 'correct'
}

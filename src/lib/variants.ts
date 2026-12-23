import type { Task } from '../content/schema'
import { SUBJECTS, getExamNumber, isSubjectId, type SubjectId } from './subjects'
import { checkAnswer, formatAnswer } from './answers'

export type VariantMode = 'full' | 'custom' | 'cart' | 'shared'

export type SavedVariant = {
  id: string
  subject: SubjectId
  name: string
  taskIds: string[]
  createdAt: number
  durationMinutes: number
  mode: VariantMode
}

export type AttemptAnswer = {
  raw?: string
  choice?: string[]
  flagged?: boolean
  selfScore?: number
  criteria?: string[]
  notes?: string
}

export type Attempt = {
  id: string
  subject: SubjectId
  name: string
  taskIds: string[]
  startedAt: number
  durationMinutes: number
  finishedAt?: number
  status: 'in_progress' | 'finished'
  answers: Record<string, AttemptAnswer>
  current: number
  variantId?: string
}

export type BuildConfig = {
  mode: VariantMode
  numbers?: number[]
  taskIds?: string[]
  seed?: number
}

export type AttemptItemStatus = 'correct' | 'incorrect' | 'unanswered' | 'self' | 'pending'

export type AttemptItemResult = {
  task: Task
  status: AttemptItemStatus
  score: number
  maxScore: number
  correct: boolean
  answered: boolean
  userAnswer: string
  expected: string
}

export type AttemptResult = {
  items: AttemptItemResult[]
  primaryScore: number
  maxPrimary: number
  correctCount: number
  incorrectCount: number
  unansweredCount: number
  selfCount: number
  pendingCount: number
  byNumber: { number: number; title: string; score: number; maxScore: number; items: AttemptItemResult[] }[]
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function mulberry32(seed: number) {
  let value = seed >>> 0
  return () => {
    value = (value + 0x6d2b79f5) >>> 0
    let t = value
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function generateTaskIds(subject: SubjectId, tasks: Task[], config: BuildConfig): string[] {
  const pool = tasks.filter((task) => task.subject === subject)
  if (config.mode === 'cart' || config.mode === 'shared') {
    const available = new Set(pool.map((task) => task.id))
    const unique: string[] = []
    for (const id of config.taskIds ?? []) {
      if (available.has(id) && !unique.includes(id)) unique.push(id)
    }
    return unique
  }

  const numbers =
    config.mode === 'full'
      ? SUBJECTS[subject].numbers.map((item) => item.number)
      : (config.numbers ?? []).filter((number) => SUBJECTS[subject].numbers.some((item) => item.number === number))
  const random = mulberry32(config.seed ?? 1)
  const picked: string[] = []
  for (const number of [...new Set(numbers)].sort((a, b) => a - b)) {
    const variants = pool.filter((task) => task.number === number)
    if (variants.length === 0) continue
    const index = Math.floor(random() * variants.length) % variants.length
    picked.push(variants[index]!.id)
  }
  return picked
}

type SharePayload = {
  v: 1
  s: SubjectId
  t: string[]
  n?: string
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(token: string): string {
  const base64 = token.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeShareToken(input: { subject: SubjectId; taskIds: string[]; name?: string }): string {
  const payload: SharePayload = {
    v: 1,
    s: input.subject,
    t: input.taskIds.slice(0, 100),
  }
  const name = input.name?.trim()
  if (name) payload.n = name.slice(0, 80)
  return toBase64Url(JSON.stringify(payload))
}

export function decodeShareToken(token: string | null | undefined): { subject: SubjectId; taskIds: string[]; name: string } | null {
  if (!token || token.length > 4000 || !/^[A-Za-z0-9_-]+$/.test(token)) return null
  try {
    const parsed = JSON.parse(fromBase64Url(token)) as Partial<SharePayload>
    if (parsed.v !== 1 || !isSubjectId(parsed.s) || !Array.isArray(parsed.t)) return null
    if (parsed.t.length === 0 || parsed.t.length > 100) return null
    if (!parsed.t.every((item) => typeof item === 'string' && item.length > 0)) return null
    const unique = [...new Set(parsed.t)]
    return {
      subject: parsed.s,
      taskIds: unique,
      name: typeof parsed.n === 'string' ? parsed.n.trim().slice(0, 80) : '',
    }
  } catch {
    return null
  }
}

export function shareHash(subject: SubjectId, token: string): string {
  return `#/${subject}/builder?share=${token}`
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
}

export function answerIsFilled(task: Task, answer: AttemptAnswer | undefined): boolean {
  if (!answer) return false
  if (task.answer.kind === 'choice') return Boolean(answer.choice && answer.choice.length > 0)
  if (task.answer.kind === 'detailed') return Boolean((answer.notes ?? answer.raw ?? '').trim())
  return Boolean((answer.raw ?? '').trim())
}

export function userAnswerText(task: Task, answer: AttemptAnswer | undefined): string {
  if (!answer) return ''
  if (task.answer.kind === 'detailed') return (answer.notes ?? answer.raw ?? '').trim()
  if (task.answer.kind === 'choice') {
    const selected = answer.choice ?? []
    return task.answer.options
      .filter((option) => selected.includes(option.value))
      .map((option) => option.label)
      .join('; ')
  }
  return (answer.raw ?? '').trim()
}

export function computeAttemptResult(attempt: Attempt, tasks: Task[]): AttemptResult {
  const byId = new Map(tasks.map((task) => [task.id, task]))
  const items: AttemptItemResult[] = []
  for (const taskId of attempt.taskIds) {
    const task = byId.get(taskId)
    if (!task) continue
    const answer = attempt.answers[taskId]
    const examNumber = getExamNumber(task.subject, task.number)
    const maxScore = examNumber?.maxScore ?? (task.answer.kind === 'detailed' ? task.answer.maxScore : 1)
    const expected = task.answer.kind === 'detailed' ? task.answer.reference : (formatAnswer(task.answer) ?? '')
    const userAnswer = userAnswerText(task, answer)
    const answered = answerIsFilled(task, answer)

    if (task.answer.kind === 'detailed') {
      const hasSelf = typeof answer?.selfScore === 'number'
      const score = hasSelf ? Math.min(maxScore, Math.max(0, answer!.selfScore!)) : 0
      items.push({
        task,
        status: hasSelf ? 'self' : 'pending',
        score,
        maxScore,
        correct: hasSelf && score >= maxScore,
        answered: hasSelf || answered,
        userAnswer,
        expected,
      })
      continue
    }

    const raw = task.answer.kind === 'choice' ? (answer?.choice ?? []) : (answer?.raw ?? '')
    const checked = checkAnswer(task.answer, raw)
    if (checked.status === 'empty') {
      items.push({ task, status: 'unanswered', score: 0, maxScore, correct: false, answered: false, userAnswer: '', expected })
    } else if (checked.status === 'correct') {
      items.push({ task, status: 'correct', score: maxScore, maxScore, correct: true, answered: true, userAnswer, expected })
    } else {
      items.push({ task, status: 'incorrect', score: 0, maxScore, correct: false, answered: true, userAnswer, expected })
    }
  }

  const byNumberMap = new Map<number, AttemptItemResult[]>()
  for (const item of items) {
    const list = byNumberMap.get(item.task.number) ?? []
    list.push(item)
    byNumberMap.set(item.task.number, list)
  }
  const byNumber = [...byNumberMap.entries()]
    .sort(([a], [b]) => a - b)
    .map(([number, list]) => ({
      number,
      title: getExamNumber(attempt.subject, number)?.shortTitle ?? list[0]!.task.topic,
      score: list.reduce((sum, item) => sum + item.score, 0),
      maxScore: list.reduce((sum, item) => sum + item.maxScore, 0),
      items: list,
    }))

  return {
    items,
    primaryScore: items.reduce((sum, item) => sum + item.score, 0),
    maxPrimary: items.reduce((sum, item) => sum + item.maxScore, 0),
    correctCount: items.filter((item) => item.status === 'correct').length,
    incorrectCount: items.filter((item) => item.status === 'incorrect').length,
    unansweredCount: items.filter((item) => item.status === 'unanswered').length,
    selfCount: items.filter((item) => item.status === 'self').length,
    pendingCount: items.filter((item) => item.status === 'pending').length,
    byNumber,
  }
}

export function mistakeTaskIds(result: AttemptResult): string[] {
  return result.items
    .filter((item) => item.status === 'incorrect' || item.status === 'unanswered' || (item.status === 'self' && item.score < item.maxScore))
    .map((item) => item.task.id)
}

export function defaultVariantName(subject: SubjectId, date = new Date()): string {
  const day = date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
  return `${SUBJECTS[subject].name}: вариант от ${day}`
}

import type { Task } from '../content/schema'
import type { TaskProgress } from '../stores/progress'

export type StatusFilter = 'all' | 'unsolved' | 'solved' | 'errors'
export type SortKey = 'number' | 'difficulty-asc' | 'difficulty-desc' | 'title'

export type BankFilters = {
  query: string
  number: number | null
  difficulty: 1 | 2 | 3 | null
  status: StatusFilter
  tag: string | null
  sort: SortKey
}

export const DEFAULT_FILTERS: BankFilters = {
  query: '',
  number: null,
  difficulty: null,
  status: 'all',
  tag: null,
  sort: 'number',
}

export function difficultyLabel(difficulty: 1 | 2 | 3): string {
  if (difficulty === 1) return 'Базовый'
  if (difficulty === 2) return 'Повышенный'
  return 'Высокий'
}

export function hasActiveFilters(filters: BankFilters): boolean {
  return Boolean(
    filters.query.trim() ||
      filters.number !== null ||
      filters.difficulty !== null ||
      filters.status !== 'all' ||
      filters.tag ||
      filters.sort !== 'number',
  )
}

function matchesQuery(task: Task, query: string): boolean {
  if (!query) return true
  const haystack = [task.title, task.statement, task.topic, task.source.label, ...task.tags].join(' ').toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

function matchesStatus(progress: TaskProgress | undefined, status: StatusFilter): boolean {
  if (status === 'all') return true
  if (status === 'solved') return Boolean(progress?.solved)
  if (status === 'errors') return Boolean(progress && !progress.solved && progress.lastStatus === 'incorrect')
  return !progress?.solved
}

export function filterTasks(
  tasks: Task[],
  filters: BankFilters,
  progress: Record<string, TaskProgress | undefined> = {},
): Task[] {
  const query = filters.query.trim()
  const filtered = tasks.filter((task) => {
    if (filters.number !== null && task.number !== filters.number) return false
    if (filters.difficulty !== null && task.difficulty !== filters.difficulty) return false
    if (filters.tag && !task.tags.includes(filters.tag)) return false
    if (!matchesStatus(progress[task.id], filters.status)) return false
    return matchesQuery(task, query)
  })
  const sorted = [...filtered]
  sorted.sort((a, b) => {
    if (filters.sort === 'difficulty-asc') return a.difficulty - b.difficulty || a.number - b.number || a.id.localeCompare(b.id)
    if (filters.sort === 'difficulty-desc') return b.difficulty - a.difficulty || a.number - b.number || a.id.localeCompare(b.id)
    if (filters.sort === 'title') return a.title.localeCompare(b.title, 'ru') || a.id.localeCompare(b.id)
    return a.number - b.number || a.difficulty - b.difficulty || a.id.localeCompare(b.id)
  })
  return sorted
}

export function collectTags(tasks: Task[]): string[] {
  return [...new Set(tasks.flatMap((task) => task.tags))].sort((a, b) => a.localeCompare(b, 'ru'))
}

export function plainSnippet(text: string, maxLength = 150): string {
  const clean = text
    .replace(/\$\$?/g, '')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/\\[,;!]/g, ' ')
    .replace(/[{}$^_]/g, ' ')
    .replace(/[*_`#>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (clean.length <= maxLength) return clean
  return `${clean.slice(0, maxLength).trimEnd()}…`
}

export function parseFilters(params: URLSearchParams): BankFilters {
  const numberRaw = Number(params.get('number'))
  const difficultyRaw = Number(params.get('difficulty'))
  const statusRaw = params.get('status')
  const sortRaw = params.get('sort')
  const difficulty = [1, 2, 3].includes(difficultyRaw) ? (difficultyRaw as 1 | 2 | 3) : null
  const status: StatusFilter = ['unsolved', 'solved', 'errors'].includes(statusRaw ?? '') ? (statusRaw as StatusFilter) : 'all'
  const sort: SortKey = ['difficulty-asc', 'difficulty-desc', 'title'].includes(sortRaw ?? '') ? (sortRaw as SortKey) : 'number'
  return {
    query: params.get('q') ?? '',
    number: Number.isInteger(numberRaw) && numberRaw > 0 ? numberRaw : null,
    difficulty,
    status,
    tag: params.get('tag') || null,
    sort,
  }
}

export function serializeFilters(filters: BankFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.query.trim()) params.set('q', filters.query.trim())
  if (filters.number !== null) params.set('number', String(filters.number))
  if (filters.difficulty !== null) params.set('difficulty', String(filters.difficulty))
  if (filters.status !== 'all') params.set('status', filters.status)
  if (filters.tag) params.set('tag', filters.tag)
  if (filters.sort !== 'number') params.set('sort', filters.sort)
  return params
}
